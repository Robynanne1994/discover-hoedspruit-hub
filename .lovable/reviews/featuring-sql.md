# Featuring: full SQL for approval

Nothing has run yet. This is the whole migration.

```sql
-- 1. Table changes (feature_requests has 0 rows)
ALTER TABLE public.feature_requests
  ADD COLUMN listing_id uuid REFERENCES public.listings(id) ON DELETE CASCADE,
  ADD COLUMN placement text,
  ADD COLUMN category_id uuid REFERENCES public.categories(id) ON DELETE CASCADE,
  ADD COLUMN weeks int,
  ADD COLUMN price_cents int NOT NULL DEFAULT 25000,
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.feature_requests ALTER COLUMN payment_status SET DEFAULT 'awaiting_payment';
ALTER TABLE public.feature_requests ALTER COLUMN status SET DEFAULT 'pending';
CREATE INDEX feature_requests_slot_idx ON public.feature_requests (placement, category_id, feature_start, feature_end);
CREATE INDEX feature_requests_listing_idx ON public.feature_requests (listing_id, created_at DESC);
CREATE INDEX feature_requests_category_idx ON public.feature_requests (category_id);
DROP POLICY IF EXISTS "Owners create own feature requests" ON public.feature_requests;
COMMENT ON COLUMN public.feature_requests.pending_id IS 'DEPRECATED: unused';
COMMENT ON COLUMN public.feature_requests.payment_intent_id IS 'Reserved for future payments';

-- 2. Helpers
CREATE OR REPLACE FUNCTION public.feature_today() RETURNS date LANGUAGE sql STABLE
SET search_path = public AS $$ SELECT (now() AT TIME ZONE 'Africa/Johannesburg')::date $$;

CREATE OR REPLACE FUNCTION public.feature_capacity() RETURNS int LANGUAGE sql IMMUTABLE AS $$ SELECT 10 $$;

-- A booking holds a place when approved, or pending and its first Monday has not passed.
CREATE OR REPLACE FUNCTION public.feature_booked(_placement text, _category uuid, _week date, _exclude uuid DEFAULT NULL)
RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::int FROM feature_requests f
  WHERE f.placement = _placement AND f.category_id IS NOT DISTINCT FROM _category
    AND f.feature_start <= _week AND f.feature_end >= _week
    AND (f.status = 'approved' OR (f.status = 'pending' AND f.feature_start >= public.feature_today()))
    AND f.id IS DISTINCT FROM _exclude
$$;

-- Item's last live date (NULL = no end). Raises if item is not live or not this listing's.
CREATE OR REPLACE FUNCTION public.feature_item_end(_listing uuid, _type text, _item uuid)
RETURNS date LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE d date; ok boolean;
BEGIN
  IF _type = 'listing' THEN
    IF _item <> _listing OR NOT EXISTS (SELECT 1 FROM listings WHERE id = _listing AND is_active) THEN
      RAISE EXCEPTION 'This listing is not live'; END IF;
    RETURN NULL;
  ELSIF _type = 'event' THEN
    SELECT e.is_active AND _listing IN (e.business_id, e.hosted_by_listing_id, e.hosted_by_listing_id_2, e.hosted_by_listing_id_3),
           coalesce(e.end_date, e.start_date) INTO ok, d FROM events e WHERE e.id = _item;
  ELSIF _type = 'special' THEN
    SELECT s.is_active AND NOT coalesce(s.is_done,false) AND s.business_id = _listing, s.valid_until
      INTO ok, d FROM specials s WHERE s.id = _item;
  ELSIF _type = 'occasion' THEN
    SELECT o.is_active AND o.linked_listing_id = _listing, least(o.end_date, o.show_until)
      INTO ok, d FROM occasions o WHERE o.id = _item;
  ELSE RAISE EXCEPTION 'Unknown item'; END IF;
  IF NOT coalesce(ok,false) OR (d IS NOT NULL AND d < public.feature_today()) THEN
    RAISE EXCEPTION 'Only live items can be featured'; END IF;
  RETURN d;
END $$;

-- 3. Availability for the weeks picker
CREATE OR REPLACE FUNCTION public.feature_availability(_listing uuid, _type text, _item uuid,
  _placement text, _category uuid, _weeks_ahead int DEFAULT 12)
RETURNS TABLE(week_start date, booked int, free int, after_end boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE first_monday date := public.feature_today() + (8 - extract(isodow FROM public.feature_today())::int);
        item_end date;
BEGIN
  IF NOT public.business_access_allowed() OR NOT public.business_can_manage(_listing) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  item_end := public.feature_item_end(_listing, _type, _item);
  RETURN QUERY SELECT w::date, public.feature_booked(_placement, _category, w::date),
    greatest(public.feature_capacity() - public.feature_booked(_placement, _category, w::date), 0),
    (item_end IS NOT NULL AND w::date > item_end)
  FROM generate_series(first_monday, first_monday + (least(greatest(_weeks_ahead,1),52) - 1) * 7, interval '7 days') w;
END $$;

-- 4. Submit
CREATE OR REPLACE FUNCTION public.submit_feature_request(_listing uuid, _type text, _item uuid,
  _placement text, _category uuid, _start date, _weeks int)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE item_end date; w date; new_id uuid;
        first_monday date := public.feature_today() + (8 - extract(isodow FROM public.feature_today())::int);
BEGIN
  IF NOT public.business_access_allowed() OR NOT public.business_can_manage(_listing) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF _weeks IS NULL OR _weeks < 1 OR _weeks > 12 THEN RAISE EXCEPTION 'Choose between 1 and 12 weeks'; END IF;
  IF extract(isodow FROM _start) <> 1 OR _start < first_monday THEN RAISE EXCEPTION 'Featuring starts from next Monday'; END IF;
  IF (_type = 'listing' AND _placement NOT IN ('home','category'))
     OR (_type IN ('event','occasion') AND _placement <> 'events')
     OR (_type = 'special' AND _placement <> 'specials') THEN RAISE EXCEPTION 'That place is not available for this item'; END IF;
  IF _placement = 'category' THEN
    IF NOT EXISTS (SELECT 1 FROM listing_categories WHERE listing_id = _listing AND category_id = _category)
       AND NOT EXISTS (SELECT 1 FROM listings WHERE id = _listing AND category_id = _category) THEN
      RAISE EXCEPTION 'Choose one of your listing''s categories'; END IF;
  ELSE _category := NULL; END IF;
  item_end := public.feature_item_end(_listing, _type, _item);
  PERFORM pg_advisory_xact_lock(hashtext('feature:' || _placement || coalesce(_category::text,'')));
  FOR i IN 0.._weeks-1 LOOP
    w := _start + i * 7;
    IF item_end IS NOT NULL AND w > item_end THEN RAISE EXCEPTION 'The week of % is after it ends', w; END IF;
    IF public.feature_booked(_placement, _category, w) >= public.feature_capacity() THEN
      RAISE EXCEPTION 'The week of % is full', w; END IF;
  END LOOP;
  INSERT INTO feature_requests(owner_id, listing_id, item_type, item_id, placement, category_id,
    feature_start, feature_end, weeks, price_cents, status, payment_status)
  VALUES (auth.uid(), _listing, _type, _item, _placement, _category,
    _start, _start + _weeks * 7 - 1, _weeks, 25000 * _weeks, 'pending', 'awaiting_payment')
  RETURNING id INTO new_id;
  RETURN new_id;
END $$;

-- 5. Withdraw (pending only)
CREATE OR REPLACE FUNCTION public.withdraw_feature_request(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r feature_requests;
BEGIN
  SELECT * INTO r FROM feature_requests WHERE id = _id FOR UPDATE;
  IF r.id IS NULL OR NOT public.business_access_allowed() OR NOT public.business_can_manage(r.listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF r.status <> 'pending' THEN RAISE EXCEPTION 'Only waiting requests can be withdrawn'; END IF;
  UPDATE feature_requests SET status = 'withdrawn', resolved_at = now(), updated_at = now() WHERE id = _id;
END $$;

-- 6. Expiry: pending and its first Monday has fully passed
CREATE OR REPLACE FUNCTION public.expire_feature_requests()
RETURNS int LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH x AS (UPDATE feature_requests SET status = 'expired', resolved_at = now(), updated_at = now()
             WHERE status = 'pending' AND feature_start < public.feature_today() RETURNING 1)
  SELECT count(*)::int FROM x
$$;

-- 7. Admin approve / reject
CREATE OR REPLACE FUNCTION public.admin_resolve_feature_request(_id uuid, _approve boolean, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r feature_requests; w date;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  PERFORM public.expire_feature_requests();
  SELECT * INTO r FROM feature_requests WHERE id = _id FOR UPDATE;
  IF r.id IS NULL OR r.status <> 'pending' THEN RAISE EXCEPTION 'Not waiting for approval'; END IF;
  IF NOT _approve AND coalesce(btrim(_note),'') = '' THEN RAISE EXCEPTION 'A message is required'; END IF;
  IF _approve THEN
    PERFORM pg_advisory_xact_lock(hashtext('feature:' || r.placement || coalesce(r.category_id::text,'')));
    w := r.feature_start;
    WHILE w <= r.feature_end LOOP
      IF (SELECT count(*) FROM feature_requests f WHERE f.status = 'approved' AND f.id <> r.id
            AND f.placement = r.placement AND f.category_id IS NOT DISTINCT FROM r.category_id
            AND f.feature_start <= w AND f.feature_end >= w) >= public.feature_capacity()
      THEN RAISE EXCEPTION 'The week of % is already full', w; END IF;
      w := w + 7;
    END LOOP;
  END IF;
  UPDATE feature_requests SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
    admin_note = nullif(btrim(_note),''), resolved_at = now(), updated_at = now() WHERE id = _id;
END $$;

-- 8. Portal list for one listing (any manager of it)
CREATE OR REPLACE FUNCTION public.my_feature_requests(_listing uuid)
RETURNS TABLE(id uuid, item_type text, item_id uuid, item_title text, placement text, category_id uuid,
  category_name text, feature_start date, feature_end date, weeks int, price_cents int,
  status text, payment_status text, admin_note text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.business_access_allowed() OR NOT public.business_can_manage(_listing) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN QUERY SELECT f.id, f.item_type, f.item_id,
    coalesce(l.title, e.title, s.title, o.title), f.placement, f.category_id, c.title,
    f.feature_start, f.feature_end, f.weeks, f.price_cents,
    CASE WHEN f.status = 'pending' AND f.feature_start < public.feature_today() THEN 'expired' ELSE f.status END,
    f.payment_status, f.admin_note, f.created_at
  FROM feature_requests f
  LEFT JOIN listings l ON f.item_type = 'listing' AND l.id = f.item_id
  LEFT JOIN events e ON f.item_type = 'event' AND e.id = f.item_id
  LEFT JOIN specials s ON f.item_type = 'special' AND s.id = f.item_id
  LEFT JOIN occasions o ON f.item_type = 'occasion' AND o.id = f.item_id
  LEFT JOIN categories c ON c.id = f.category_id
  WHERE f.listing_id = _listing ORDER BY f.feature_start DESC, f.created_at DESC;
END $$;

-- 9. Public: what is paid-featured today (empty while the business switch is off)
CREATE OR REPLACE FUNCTION public.active_paid_features(_placement text, _category uuid DEFAULT NULL)
RETURNS TABLE(item_type text, item_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.item_type, f.item_id FROM feature_requests f
  WHERE public.business_features_enabled() AND f.status = 'approved'
    AND f.placement = _placement AND f.category_id IS NOT DISTINCT FROM _category
    AND public.feature_today() BETWEEN f.feature_start AND f.feature_end
  ORDER BY f.resolved_at
  LIMIT 10
$$;

-- 10. Permissions
REVOKE EXECUTE ON FUNCTION public.feature_booked(text,uuid,date,uuid), public.feature_item_end(uuid,text,uuid),
  public.expire_feature_requests() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.feature_availability(uuid,text,uuid,text,uuid,int),
  public.submit_feature_request(uuid,text,uuid,text,uuid,date,int), public.withdraw_feature_request(uuid),
  public.admin_resolve_feature_request(uuid,boolean,text), public.my_feature_requests(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.feature_availability(uuid,text,uuid,text,uuid,int),
  public.submit_feature_request(uuid,text,uuid,text,uuid,date,int), public.withdraw_feature_request(uuid),
  public.admin_resolve_feature_request(uuid,boolean,text), public.my_feature_requests(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.active_paid_features(text,uuid) TO anon, authenticated;

-- 11. Daily expiry at 00:05 Johannesburg (22:05 UTC), once a day
SELECT cron.schedule('feature-expiry-daily', '5 22 * * *', $$SELECT public.expire_feature_requests()$$);
```

Notes:
- "Today" and every week are Johannesburg dates. Earliest start is next Monday.
- A pending request still holds its places all through its first Monday, and expires once that Monday ends.
- Your manual Featured switch is not touched; the up-to-2 cap on your picks is applied where the lists are shown.
