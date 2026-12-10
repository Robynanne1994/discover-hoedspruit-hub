DROP FUNCTION IF EXISTS public.portal_submission_quota(uuid);
DROP FUNCTION IF EXISTS public.portal_month_usage(uuid, date);
DROP FUNCTION IF EXISTS public.my_portal_posts(uuid);

CREATE FUNCTION public.portal_month_usage(_listing_id uuid, _month date)
RETURNS TABLE(included_used int, used_on_title text, used_on_kind text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH s AS (
    SELECT 'event'::text AS kind, payload->>'title' AS title, created_at FROM events_pending
      WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved')
    UNION ALL SELECT 'special', payload->>'title', created_at FROM specials_pending
      WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved')
    UNION ALL SELECT 'occasion', payload->>'title', created_at FROM occasions_pending
      WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved'))
  SELECT (SELECT count(*)::int FROM s),
         (SELECT title FROM s ORDER BY created_at DESC LIMIT 1),
         (SELECT kind FROM s ORDER BY created_at DESC LIMIT 1)
$$;

CREATE FUNCTION public.portal_submission_quota(_listing_id uuid)
RETURNS TABLE(included_used int, included_limit int, next_billing text, resets_on date, used_on_title text, used_on_kind text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE m date := date_trunc('month', (now() AT TIME ZONE 'Africa/Johannesburg'))::date; u record;
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO u FROM public.portal_month_usage(_listing_id, m);
  RETURN QUERY SELECT u.included_used, 1,
    CASE WHEN u.included_used < 1 THEN 'included' ELSE 'extra' END,
    (m + interval '1 month')::date, u.used_on_title, u.used_on_kind;
END $$;

CREATE OR REPLACE FUNCTION public.submit_portal_post(_listing_id uuid, _kind text, _payload jsonb, _poster_path text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m date := date_trunc('month', (now() AT TIME ZONE 'Africa/Johannesburg'))::date;
        used int; bill text; new_id uuid;
BEGIN
  IF NOT public.business_access_allowed() OR NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  PERFORM public.portal_post_validate(_kind, _payload);
  IF NOT public.portal_poster_ok(_poster_path) THEN RAISE EXCEPTION 'Invalid poster path'; END IF;
  PERFORM 1 FROM listings WHERE id=_listing_id FOR UPDATE;
  SELECT u.included_used INTO used FROM public.portal_month_usage(_listing_id, m) u;
  bill := CASE WHEN used < 1 THEN 'included' ELSE 'extra' END;
  IF _kind='event' THEN
    INSERT INTO events_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, _payload, bill, m, _poster_path) RETURNING id INTO new_id;
  ELSIF _kind='special' THEN
    INSERT INTO specials_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, _payload, bill, m, _poster_path) RETURNING id INTO new_id;
  ELSE
    INSERT INTO occasions_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, _payload, bill, m, _poster_path) RETURNING id INTO new_id;
  END IF;
  RETURN new_id;
END $$;

CREATE FUNCTION public.my_portal_posts(_listing_id uuid)
RETURNS TABLE(kind text, id uuid, status text, billing text, billing_month date, payload jsonb, admin_note text, poster_path text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN QUERY
    SELECT 'event'::text, e.id, e.status, e.billing, e.billing_month, e.payload - '_slot', e.admin_note, e.poster_path, e.created_at FROM events_pending e WHERE e.listing_id=_listing_id AND e.billing IS NOT NULL
    UNION ALL SELECT 'special'::text, s.id, s.status, s.billing, s.billing_month, s.payload - '_slot', s.admin_note, s.poster_path, s.created_at FROM specials_pending s WHERE s.listing_id=_listing_id AND s.billing IS NOT NULL
    UNION ALL SELECT 'occasion'::text, o.id, o.status, o.billing, o.billing_month, o.payload - '_slot', o.admin_note, o.poster_path, o.created_at FROM occasions_pending o WHERE o.listing_id=_listing_id
    ORDER BY 9 DESC;
END $$;

REVOKE EXECUTE ON FUNCTION public.portal_month_usage(uuid,date) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.portal_submission_quota(uuid), public.my_portal_posts(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.portal_submission_quota(uuid), public.my_portal_posts(uuid) TO authenticated;