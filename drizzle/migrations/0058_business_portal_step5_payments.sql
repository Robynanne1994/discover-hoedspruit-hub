CREATE TABLE public.business_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  tier text NOT NULL DEFAULT 'first',
  plan_interval text NOT NULL DEFAULT 'month',
  amount_cents integer NOT NULL,
  status text NOT NULL DEFAULT 'awaiting_payment',
  current_period_start date,
  current_period_end date,
  next_charge_on date,
  anchor_day integer,
  retry_count integer NOT NULL DEFAULT 0,
  last_attempt_on date,
  locked_on date,
  card_brand text,
  card_last4 text,
  cancel_requested_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX business_subscriptions_owner_idx ON public.business_subscriptions(owner_id, created_at DESC);
CREATE INDEX business_subscriptions_listing_idx ON public.business_subscriptions(listing_id);
CREATE UNIQUE INDEX business_subscriptions_one_open ON public.business_subscriptions(listing_id)
  WHERE status IN ('awaiting_payment','active','past_due','locked','cancelling');
ALTER TABLE public.business_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins read subscriptions" ON public.business_subscriptions FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.billing_authorizations (
  subscription_id uuid PRIMARY KEY REFERENCES public.business_subscriptions(id) ON DELETE CASCADE,
  authorization_code text NOT NULL,
  email text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.billing_authorizations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.billing_authorizations FROM anon, authenticated;

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  listing_id uuid REFERENCES public.listings(id) ON DELETE SET NULL,
  subscription_id uuid REFERENCES public.business_subscriptions(id) ON DELETE SET NULL,
  kind text NOT NULL,
  item_kind text,
  item_id uuid,
  description text NOT NULL,
  amount_cents integer NOT NULL,
  refunded_cents integer NOT NULL DEFAULT 0,
  refund_pending_cents integer NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'ZAR',
  status text NOT NULL DEFAULT 'pending',
  reference text NOT NULL UNIQUE,
  access_code text,
  authorization_url text,
  paystack_transaction_id bigint,
  period_start date,
  period_end date,
  failure_reason text,
  paid_at timestamptz,
  receipt_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_owner_idx ON public.payments(owner_id, created_at DESC);
CREATE INDEX payments_listing_idx ON public.payments(listing_id);
CREATE INDEX payments_subscription_idx ON public.payments(subscription_id);
CREATE INDEX payments_item_idx ON public.payments(item_id);
CREATE INDEX payments_refund_pending_idx ON public.payments(refund_pending_cents) WHERE refund_pending_cents > 0;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins read payments" ON public.payments FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

ALTER TABLE public.events_pending ADD COLUMN IF NOT EXISTS payment_status text;
ALTER TABLE public.specials_pending ADD COLUMN IF NOT EXISTS payment_status text;
ALTER TABLE public.occasions_pending ADD COLUMN IF NOT EXISTS payment_status text;

-- Is this listing's plan paid up?
CREATE OR REPLACE FUNCTION public.portal_plan_ok(_listing uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM business_subscriptions s WHERE s.listing_id = _listing
    AND s.status IN ('active','past_due','cancelling')
    AND (s.current_period_end IS NULL OR s.status <> 'cancelling' OR s.current_period_end >= public.feature_today()))
$$;

-- Block portal writes from a business whose plan is not paid.
CREATE OR REPLACE FUNCTION public.portal_plan_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE lid uuid;
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'listings' THEN
    lid := NEW.id;
    IF NOT EXISTS (SELECT 1 FROM listing_managers m WHERE m.listing_id = lid AND m.user_id = auth.uid()) THEN RETURN NEW; END IF;
  ELSE
    lid := NEW.listing_id;
    IF NEW.status IS DISTINCT FROM 'pending' THEN RETURN NEW; END IF;
    IF TG_OP = 'UPDATE' AND OLD.status = 'pending' THEN RETURN NEW; END IF;
  END IF;
  IF lid IS NOT NULL AND NOT public.portal_plan_ok(lid) THEN
    RAISE EXCEPTION 'Your plan needs to be paid before you can do this';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER portal_plan_guard BEFORE UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.portal_plan_guard();
CREATE TRIGGER portal_plan_guard BEFORE INSERT OR UPDATE ON public.events_pending FOR EACH ROW EXECUTE FUNCTION public.portal_plan_guard();
CREATE TRIGGER portal_plan_guard BEFORE INSERT OR UPDATE ON public.specials_pending FOR EACH ROW EXECUTE FUNCTION public.portal_plan_guard();
CREATE TRIGGER portal_plan_guard BEFORE INSERT OR UPDATE ON public.occasions_pending FOR EACH ROW EXECUTE FUNCTION public.portal_plan_guard();
CREATE TRIGGER portal_plan_guard BEFORE INSERT OR UPDATE ON public.feature_requests FOR EACH ROW EXECUTE FUNCTION public.portal_plan_guard();
CREATE TRIGGER portal_plan_guard BEFORE INSERT OR UPDATE ON public.listing_edits_pending FOR EACH ROW EXECUTE FUNCTION public.portal_plan_guard();

-- Extra posts wait for payment.
CREATE OR REPLACE FUNCTION public.portal_post_payment_default()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.billing = 'extra' AND NEW.payment_status IS NULL THEN NEW.payment_status := 'awaiting_payment'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER portal_post_payment_default BEFORE INSERT ON public.events_pending FOR EACH ROW EXECUTE FUNCTION public.portal_post_payment_default();
CREATE TRIGGER portal_post_payment_default BEFORE INSERT ON public.specials_pending FOR EACH ROW EXECUTE FUNCTION public.portal_post_payment_default();
CREATE TRIGGER portal_post_payment_default BEFORE INSERT ON public.occasions_pending FOR EACH ROW EXECUTE FUNCTION public.portal_post_payment_default();

-- Queue a refund for whatever was paid for an item (all of it, or a set amount).
CREATE OR REPLACE FUNCTION public.queue_item_refund(_item uuid, _cents integer DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE payments SET refund_pending_cents = LEAST(amount_cents - refunded_cents,
      coalesce(_cents, amount_cents - refunded_cents)), updated_at = now()
   WHERE item_id = _item AND status IN ('paid','partly_refunded') AND amount_cents > refunded_cents;
END $$;
REVOKE EXECUTE ON FUNCTION public.queue_item_refund(uuid, integer) FROM public, anon, authenticated;

-- Refund when a paid post is rejected or withdrawn.
CREATE OR REPLACE FUNCTION public.portal_post_refund_on_end()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IN ('rejected','withdrawn') AND OLD.status IS DISTINCT FROM NEW.status AND NEW.payment_status = 'paid' THEN
    PERFORM public.queue_item_refund(NEW.id, NULL);
    NEW.payment_status := 'refunded';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER portal_post_refund_on_end BEFORE UPDATE ON public.events_pending FOR EACH ROW EXECUTE FUNCTION public.portal_post_refund_on_end();
CREATE TRIGGER portal_post_refund_on_end BEFORE UPDATE ON public.specials_pending FOR EACH ROW EXECUTE FUNCTION public.portal_post_refund_on_end();
CREATE TRIGGER portal_post_refund_on_end BEFORE UPDATE ON public.occasions_pending FOR EACH ROW EXECUTE FUNCTION public.portal_post_refund_on_end();

-- Refund when a paid featuring request is rejected, withdrawn or expires.
CREATE OR REPLACE FUNCTION public.feature_refund_on_end()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IN ('rejected','withdrawn','expired') AND OLD.status IS DISTINCT FROM NEW.status AND NEW.payment_status = 'paid' THEN
    PERFORM public.queue_item_refund(NEW.id, NULL);
    NEW.payment_status := 'refunded';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER feature_refund_on_end BEFORE UPDATE ON public.feature_requests FOR EACH ROW EXECUTE FUNCTION public.feature_refund_on_end();

-- Unpaid featuring requests hold a place for one hour only.
CREATE OR REPLACE FUNCTION public.feature_booked(_placement text, _category uuid, _week date, _exclude uuid DEFAULT NULL::uuid)
 RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT count(*)::int FROM feature_requests f
  WHERE f.placement = _placement AND f.category_id IS NOT DISTINCT FROM _category
    AND f.feature_start <= _week AND f.feature_end >= _week
    AND (f.status = 'approved' OR (f.status = 'pending' AND f.feature_start >= public.feature_today()
         AND (f.payment_status = 'paid' OR f.created_at > now() - interval '1 hour')))
    AND f.id IS DISTINCT FROM _exclude
$function$;

-- Cancel a featuring booking: before it starts, full refund; after, only unstarted weeks.
CREATE OR REPLACE FUNCTION public.cancel_feature_request(_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r feature_requests; started int; refund int;
BEGIN
  SELECT * INTO r FROM feature_requests WHERE id = _id FOR UPDATE;
  IF r.id IS NULL OR NOT public.business_can_manage(r.listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF r.status NOT IN ('pending','approved') THEN RAISE EXCEPTION 'This booking cannot be cancelled'; END IF;
  IF r.status = 'pending' OR r.feature_start > public.feature_today() THEN
    UPDATE feature_requests SET status = 'withdrawn', resolved_at = now(), updated_at = now() WHERE id = _id;
    RETURN CASE WHEN r.payment_status = 'paid' THEN r.price_cents ELSE 0 END;
  END IF;
  started := ((public.feature_today() - r.feature_start) / 7) + 1;
  IF started >= r.weeks THEN RAISE EXCEPTION 'Every week of this booking has already started'; END IF;
  refund := (r.weeks - started) * 25000;
  UPDATE feature_requests SET weeks = started, feature_end = r.feature_start + started * 7 - 1,
    admin_note = trim(coalesce(admin_note,'') || ' Cancelled by the business after ' || started || ' week(s).'), updated_at = now()
   WHERE id = _id;
  IF r.payment_status = 'paid' THEN PERFORM public.queue_item_refund(_id, refund); END IF;
  RETURN refund;
END $$;
REVOKE EXECUTE ON FUNCTION public.cancel_feature_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_feature_request(uuid) TO authenticated;

-- Admin can set a plan status by hand.
CREATE OR REPLACE FUNCTION public.admin_set_subscription_status(_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF _status NOT IN ('active','past_due','locked','cancelling','cancelled','ended') THEN RAISE EXCEPTION 'Unknown status'; END IF;
  UPDATE business_subscriptions SET status = _status, updated_at = now(),
    locked_on = CASE WHEN _status = 'locked' THEN coalesce(locked_on, public.feature_today()) WHEN _status = 'active' THEN NULL ELSE locked_on END,
    retry_count = CASE WHEN _status = 'active' THEN 0 ELSE retry_count END
   WHERE id = _id;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_subscription_status(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_subscription_status(uuid, text) TO authenticated;

-- my_portal_posts now includes payment status.
DROP FUNCTION IF EXISTS public.my_portal_posts(uuid);
CREATE FUNCTION public.my_portal_posts(_listing_id uuid)
 RETURNS TABLE(kind text, id uuid, status text, billing text, billing_month date, payload jsonb, admin_note text, poster_path text, created_at timestamp with time zone, payment_status text)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN QUERY
    SELECT 'event'::text, e.id, e.status, e.billing, e.billing_month, e.payload - '_slot', e.admin_note, e.poster_path, e.created_at, e.payment_status FROM events_pending e WHERE e.listing_id=_listing_id AND e.billing IS NOT NULL
    UNION ALL SELECT 'special'::text, s.id, s.status, s.billing, s.billing_month, s.payload - '_slot', s.admin_note, s.poster_path, s.created_at, s.payment_status FROM specials_pending s WHERE s.listing_id=_listing_id AND s.billing IS NOT NULL
    UNION ALL SELECT 'occasion'::text, o.id, o.status, o.billing, o.billing_month, o.payload - '_slot', o.admin_note, o.poster_path, o.created_at, o.payment_status FROM occasions_pending o WHERE o.listing_id=_listing_id
    ORDER BY 9 DESC;
END $function$;
REVOKE EXECUTE ON FUNCTION public.my_portal_posts(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_portal_posts(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.portal_plan_ok(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.portal_plan_ok(uuid) TO authenticated;