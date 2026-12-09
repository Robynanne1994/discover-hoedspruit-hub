-- 1. Table and columns
CREATE TABLE public.occasions_pending (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  occasion_id uuid REFERENCES public.occasions(id) ON DELETE SET NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  feature_requested boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending',
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.occasions_pending TO authenticated;
GRANT ALL ON public.occasions_pending TO service_role;
ALTER TABLE public.occasions_pending ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage occasions pending" ON public.occasions_pending FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.events_pending    ADD COLUMN billing text, ADD COLUMN billing_month date, ADD COLUMN poster_path text, ADD COLUMN created_item_id uuid;
ALTER TABLE public.specials_pending  ADD COLUMN billing text, ADD COLUMN billing_month date, ADD COLUMN poster_path text, ADD COLUMN created_item_id uuid;
ALTER TABLE public.occasions_pending ADD COLUMN billing text, ADD COLUMN billing_month date, ADD COLUMN poster_path text, ADD COLUMN created_item_id uuid;

DROP POLICY "Owners create own events pending" ON public.events_pending;
DROP POLICY "Owners update own pending events" ON public.events_pending;
DROP POLICY "Owners create own specials pending" ON public.specials_pending;
DROP POLICY "Owners update own pending specials" ON public.specials_pending;

CREATE OR REPLACE FUNCTION public.portal_post_validate(_kind text, _p jsonb)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE k text; allowed text[];
BEGIN
  allowed := CASE _kind
    WHEN 'special' THEN ARRAY['title','description','start_date','end_date','price','booking_link','contact_phone','contact_email']
    WHEN 'event'   THEN ARRAY['title','description','start_date','end_date','start_time','end_time','price','booking_link','contact_phone','contact_email','location']
    WHEN 'occasion' THEN ARRAY['title','description','start_date','end_date','start_time','end_time','price','booking_link','contact_phone','contact_email','location']
    ELSE NULL END;
  IF allowed IS NULL THEN RAISE EXCEPTION 'Unknown type'; END IF;
  FOR k IN SELECT jsonb_object_keys(_p) LOOP
    IF NOT k = ANY(allowed) THEN RAISE EXCEPTION 'Field not allowed: %', k; END IF;
    IF jsonb_typeof(_p->k) NOT IN ('string','null') THEN RAISE EXCEPTION 'Invalid value: %', k; END IF;
  END LOOP;
  IF coalesce(btrim(_p->>'title'),'') = '' THEN RAISE EXCEPTION 'Title is required'; END IF;
  IF length(_p->>'title') > 120 OR length(coalesce(_p->>'description','')) > 2000
     OR length(coalesce(_p->>'location','')) > 200 OR length(coalesce(_p->>'price','')) > 60
     OR length(coalesce(_p->>'booking_link','')) > 500 OR length(coalesce(_p->>'contact_email','')) > 254
     OR length(coalesce(_p->>'contact_phone','')) > 30
     OR length(coalesce(_p->>'start_time','')) > 10 OR length(coalesce(_p->>'end_time','')) > 10
  THEN RAISE EXCEPTION 'Text too long'; END IF;
  IF nullif(_p->>'booking_link','') IS NOT NULL AND _p->>'booking_link' !~* '^https?://' THEN RAISE EXCEPTION 'Link must start with http:// or https://'; END IF;
  IF nullif(_p->>'contact_phone','') IS NOT NULL AND _p->>'contact_phone' !~ '^[0-9 +()-]+$' THEN RAISE EXCEPTION 'Invalid phone number'; END IF;
  IF nullif(_p->>'contact_email','') IS NOT NULL AND _p->>'contact_email' !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF nullif(_p->>'start_date','') IS NOT NULL AND nullif(_p->>'end_date','') IS NOT NULL
     AND (_p->>'end_date')::date < (_p->>'start_date')::date THEN RAISE EXCEPTION 'End date is before start date'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.portal_poster_ok(_path text)
RETURNS boolean LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT _path IS NULL OR (_path LIKE auth.uid()::text || '/%' AND position('..' in _path) = 0)
$$;

CREATE OR REPLACE FUNCTION public.portal_month_usage(_listing_id uuid, _month date)
RETURNS TABLE(event_used int, special_used int) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH s AS (
    SELECT billing, 'event' AS slot FROM events_pending WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved')
    UNION ALL SELECT billing, 'special' FROM specials_pending WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved')
    UNION ALL SELECT billing, payload->>'_slot' FROM occasions_pending WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved'))
  SELECT count(*) FILTER (WHERE slot='event')::int, count(*) FILTER (WHERE slot='special')::int FROM s
$$;

CREATE OR REPLACE FUNCTION public.portal_submission_quota(_listing_id uuid)
RETURNS TABLE(event_used int, special_used int, event_billing text, special_billing text, occasion_billing text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE m date := date_trunc('month', (now() AT TIME ZONE 'Africa/Johannesburg'))::date; e int; s int;
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT u.event_used, u.special_used INTO e, s FROM public.portal_month_usage(_listing_id, m) u;
  RETURN QUERY SELECT e, s,
    CASE WHEN e < 1 THEN 'included' ELSE 'extra' END,
    CASE WHEN s < 1 THEN 'included' ELSE 'extra' END,
    CASE WHEN e < 1 OR s < 1 THEN 'included' ELSE 'extra' END;
END $$;

CREATE OR REPLACE FUNCTION public.submit_portal_post(_listing_id uuid, _kind text, _payload jsonb, _poster_path text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m date := date_trunc('month', (now() AT TIME ZONE 'Africa/Johannesburg'))::date;
        e int; s int; bill text; slot text; p jsonb := _payload; new_id uuid;
BEGIN
  IF NOT public.business_access_allowed() OR NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  PERFORM public.portal_post_validate(_kind, _payload);
  IF NOT public.portal_poster_ok(_poster_path) THEN RAISE EXCEPTION 'Invalid poster path'; END IF;
  PERFORM 1 FROM listings WHERE id=_listing_id FOR UPDATE;
  SELECT u.event_used, u.special_used INTO e, s FROM public.portal_month_usage(_listing_id, m) u;
  IF _kind='event' THEN bill := CASE WHEN e<1 THEN 'included' ELSE 'extra' END;
    INSERT INTO events_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, p, bill, m, _poster_path) RETURNING id INTO new_id;
  ELSIF _kind='special' THEN bill := CASE WHEN s<1 THEN 'included' ELSE 'extra' END;
    INSERT INTO specials_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, p, bill, m, _poster_path) RETURNING id INTO new_id;
  ELSE
    slot := CASE WHEN e<1 THEN 'event' WHEN s<1 THEN 'special' ELSE NULL END;
    bill := CASE WHEN slot IS NULL THEN 'extra' ELSE 'included' END;
    IF slot IS NOT NULL THEN p := p || jsonb_build_object('_slot', slot); END IF;
    INSERT INTO occasions_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, p, bill, m, _poster_path) RETURNING id INTO new_id;
  END IF;
  RETURN new_id;
END $$;

CREATE OR REPLACE FUNCTION public.resubmit_portal_post(_kind text, _id uuid, _payload jsonb, _poster_path text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; old_poster text;
BEGIN
  IF NOT public.business_access_allowed() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  PERFORM public.portal_post_validate(_kind, _payload);
  IF NOT public.portal_poster_ok(_poster_path) THEN RAISE EXCEPTION 'Invalid poster path'; END IF;
  IF _kind='event' THEN SELECT * INTO r FROM events_pending WHERE id=_id FOR UPDATE;
  ELSIF _kind='special' THEN SELECT * INTO r FROM specials_pending WHERE id=_id FOR UPDATE;
  ELSE SELECT * INTO r FROM occasions_pending WHERE id=_id FOR UPDATE; END IF;
  IF r.id IS NULL OR r.owner_id <> auth.uid() OR r.status <> 'changes_requested'
     OR NOT public.business_can_manage(r.listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  old_poster := CASE WHEN r.poster_path IS DISTINCT FROM _poster_path THEN r.poster_path END;
  IF _kind='event' THEN UPDATE events_pending SET payload=_payload, poster_path=_poster_path, status='pending' WHERE id=_id;
  ELSIF _kind='special' THEN UPDATE specials_pending SET payload=_payload, poster_path=_poster_path, status='pending' WHERE id=_id;
  ELSE UPDATE occasions_pending SET payload=_payload || CASE WHEN r.payload ? '_slot' THEN jsonb_build_object('_slot', r.payload->'_slot') ELSE '{}'::jsonb END, poster_path=_poster_path, status='pending' WHERE id=_id;
  END IF;
  RETURN old_poster;
END $$;

CREATE OR REPLACE FUNCTION public.withdraw_portal_post(_kind text, _id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _kind='event' THEN UPDATE events_pending SET status='withdrawn', resolved_at=now() WHERE id=_id AND owner_id=auth.uid() AND status='pending';
  ELSIF _kind='special' THEN UPDATE specials_pending SET status='withdrawn', resolved_at=now() WHERE id=_id AND owner_id=auth.uid() AND status='pending';
  ELSE UPDATE occasions_pending SET status='withdrawn', resolved_at=now() WHERE id=_id AND owner_id=auth.uid() AND status='pending'; END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not allowed'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.my_portal_posts(_listing_id uuid)
RETURNS TABLE(kind text, id uuid, status text, billing text, payload jsonb, admin_note text, poster_path text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN QUERY
    SELECT 'event'::text, e.id, e.status, e.billing, e.payload - '_slot', e.admin_note, e.poster_path, e.created_at FROM events_pending e WHERE e.listing_id=_listing_id AND e.billing IS NOT NULL
    UNION ALL SELECT 'special'::text, s.id, s.status, s.billing, s.payload - '_slot', s.admin_note, s.poster_path, s.created_at FROM specials_pending s WHERE s.listing_id=_listing_id AND s.billing IS NOT NULL
    UNION ALL SELECT 'occasion'::text, o.id, o.status, o.billing, o.payload - '_slot', o.admin_note, o.poster_path, o.created_at FROM occasions_pending o WHERE o.listing_id=_listing_id
    ORDER BY 8 DESC;
END $$;

CREATE OR REPLACE FUNCTION public.portal_event_date_text(_s date, _e date)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN _s IS NULL THEN ''
    WHEN _e IS NULL OR _e = _s THEN to_char(_s, 'FMDD FMMonth YYYY')
    WHEN extract(year FROM _s) = extract(year FROM _e)
      THEN to_char(_s, 'FMDD FMMonth') || ' - ' || to_char(_e, 'FMDD FMMonth YYYY')
    ELSE to_char(_s, 'FMDD FMMonth YYYY') || ' - ' || to_char(_e, 'FMDD FMMonth YYYY')
  END
$$;

CREATE OR REPLACE FUNCTION public.admin_resolve_portal_post(_kind text, _id uuid, _action text, _note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; p jsonb; l record; item uuid; st text;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF _action IN ('reject','changes') AND coalesce(btrim(_note),'')='' THEN RAISE EXCEPTION 'A message is required'; END IF;
  IF _kind='event' THEN SELECT * INTO r FROM events_pending WHERE id=_id FOR UPDATE;
  ELSIF _kind='special' THEN SELECT * INTO r FROM specials_pending WHERE id=_id FOR UPDATE;
  ELSE SELECT * INTO r FROM occasions_pending WHERE id=_id FOR UPDATE; END IF;
  IF r.id IS NULL OR r.status <> 'pending' THEN RAISE EXCEPTION 'Not waiting for approval'; END IF;
  p := r.payload; SELECT id, title INTO l FROM listings WHERE id=r.listing_id;
  IF _action='approve' THEN
    IF _kind='event' THEN
      INSERT INTO events(title, date, description, start_date, end_date, start_time, end_time, price,
        booking_link, contact_phone, contact_email, location, business_id, hosted_by_listing_id, hosted_by_name, is_active)
      VALUES (p->>'title',
        public.portal_event_date_text(nullif(p->>'start_date','')::date, nullif(p->>'end_date','')::date),
        nullif(p->>'description',''), nullif(p->>'start_date','')::date, nullif(p->>'end_date','')::date,
        nullif(p->>'start_time',''), nullif(p->>'end_time',''), nullif(p->>'price',''),
        nullif(p->>'booking_link',''), nullif(p->>'contact_phone',''), nullif(p->>'contact_email',''), nullif(p->>'location',''),
        l.id, l.id, l.title, false) RETURNING id INTO item;
    ELSIF _kind='special' THEN
      INSERT INTO specials(title, description, valid_from, valid_until, price, booking_link,
        contact_phone, contact_email, business_id, business_name, is_active)
      VALUES (p->>'title', nullif(p->>'description',''), nullif(p->>'start_date','')::date, nullif(p->>'end_date','')::date,
        nullif(p->>'price',''), nullif(p->>'booking_link',''), nullif(p->>'contact_phone',''), nullif(p->>'contact_email',''),
        l.id, l.title, false) RETURNING id INTO item;
    ELSE
      INSERT INTO occasions(title, description, start_date, end_date, start_time, end_time, price,
        booking_links, contact_phone, contact_email, location, linked_listing_id, linked_listing, is_active)
      VALUES (p->>'title', nullif(p->>'description',''), nullif(p->>'start_date','')::date, nullif(p->>'end_date','')::date,
        nullif(p->>'start_time',''), nullif(p->>'end_time',''), nullif(p->>'price',''),
        CASE WHEN nullif(p->>'booking_link','') IS NULL THEN '{}'::text[] ELSE ARRAY[p->>'booking_link'] END,
        nullif(p->>'contact_phone',''), nullif(p->>'contact_email',''), nullif(p->>'location',''),
        l.id, l.title, false) RETURNING id INTO item;
    END IF;
    st := 'approved';
  ELSIF _action='reject' THEN st := 'rejected';
  ELSIF _action='changes' THEN st := 'changes_requested';
  ELSE RAISE EXCEPTION 'Unknown action'; END IF;
  IF _kind='event' THEN UPDATE events_pending SET status=st, admin_note=_note, created_item_id=item, event_id=item,
      resolved_at=CASE WHEN st='changes_requested' THEN NULL ELSE now() END WHERE id=_id;
  ELSIF _kind='special' THEN UPDATE specials_pending SET status=st, admin_note=_note, created_item_id=item, special_id=item,
      resolved_at=CASE WHEN st='changes_requested' THEN NULL ELSE now() END WHERE id=_id;
  ELSE UPDATE occasions_pending SET status=st, admin_note=_note, created_item_id=item, occasion_id=item,
      resolved_at=CASE WHEN st='changes_requested' THEN NULL ELSE now() END WHERE id=_id; END IF;
  RETURN item;
END $$;

REVOKE EXECUTE ON FUNCTION public.portal_month_usage(uuid,date) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.portal_submission_quota(uuid), public.submit_portal_post(uuid,text,jsonb,text),
  public.resubmit_portal_post(text,uuid,jsonb,text), public.withdraw_portal_post(text,uuid),
  public.my_portal_posts(uuid), public.admin_resolve_portal_post(text,uuid,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.portal_submission_quota(uuid), public.submit_portal_post(uuid,text,jsonb,text),
  public.resubmit_portal_post(text,uuid,jsonb,text), public.withdraw_portal_post(text,uuid),
  public.my_portal_posts(uuid), public.admin_resolve_portal_post(text,uuid,text,text) TO authenticated;

CREATE POLICY "Managers upload own portal posters" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='portal-submissions' AND (storage.foldername(name))[1] = auth.uid()::text
              AND position('..' in name) = 0 AND public.business_access_allowed());
CREATE POLICY "Uploaders and admins read portal posters" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='portal-submissions' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(),'admin')));
CREATE POLICY "Uploaders and admins delete portal posters" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id='portal-submissions' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(),'admin')));