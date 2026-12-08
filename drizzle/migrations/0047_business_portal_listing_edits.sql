-- 1. Who can manage
CREATE OR REPLACE FUNCTION public.business_can_manage(_listing_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.business_access_allowed()
     AND EXISTS (SELECT 1 FROM public.listing_managers m
                  WHERE m.listing_id = _listing_id AND m.user_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.business_can_manage(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.business_can_manage(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.my_managed_listings()
RETURNS TABLE(id uuid, title text, location text, is_active boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT l.id, l.title, l.location, l.is_active
    FROM public.listing_managers m JOIN public.listings l ON l.id = m.listing_id
   WHERE m.user_id = auth.uid() AND public.business_access_allowed()
   ORDER BY l.title
$$;
REVOKE EXECUTE ON FUNCTION public.my_managed_listings() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_managed_listings() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_managed_listing(_listing_id uuid)
RETURNS SETOF public.listings LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.listings WHERE id = _listing_id AND public.business_can_manage(_listing_id)
$$;
REVOKE EXECUTE ON FUNCTION public.get_managed_listing(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_managed_listing(uuid) TO authenticated;

-- 5. Edit log
CREATE TABLE public.listing_edit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  field text NOT NULL,
  old_value jsonb,
  new_value jsonb,
  source text NOT NULL CHECK (source IN ('instant', 'approved')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX listing_edit_log_created_idx ON public.listing_edit_log (created_at DESC);
GRANT SELECT ON public.listing_edit_log TO authenticated;
GRANT ALL ON public.listing_edit_log TO service_role;
ALTER TABLE public.listing_edit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read edit log" ON public.listing_edit_log
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 3. Validation helpers
CREATE OR REPLACE FUNCTION public.portal_valid_url(_v text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT _v IS NULL OR _v = '' OR (_v ~* '^https?://[^\s]+$' AND length(_v) <= 500)
$$;
CREATE OR REPLACE FUNCTION public.portal_valid_phone(_v text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT _v IS NULL OR _v = '' OR (_v ~ '^[0-9 +()\-]+$' AND length(_v) <= 40)
$$;

CREATE OR REPLACE FUNCTION public.save_managed_listing(_listing_id uuid, _changes jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _allowed text[] := ARRAY[
    'description','long_description',
    'opening_hours','opening_hours_label','additional_hours','special_hours_label','special_open_hours',
    'phone','phone_label','additional_phones','additional_phone_labels',
    'whatsapp','whatsapp_label','additional_whatsapps','additional_whatsapp_labels',
    'website','website_label','additional_websites','additional_website_labels',
    'facebook','instagram','other_socials','other_socials_labels'];
  _key text; _old jsonb; _new jsonb; _before jsonb; _after public.listings;
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF jsonb_typeof(_changes) <> 'object' THEN RAISE EXCEPTION 'Invalid changes'; END IF;
  FOR _key IN SELECT jsonb_object_keys(_changes) LOOP
    IF NOT _key = ANY(_allowed) THEN RAISE EXCEPTION 'Field % cannot be edited here', _key; END IF;
  END LOOP;
  SELECT to_jsonb(l) INTO _before FROM public.listings l WHERE id = _listing_id FOR UPDATE;

  FOR _key IN SELECT jsonb_object_keys(_changes) LOOP
    IF _key IN ('website','facebook','instagram') THEN
      IF NOT public.portal_valid_url(_changes->>_key) THEN RAISE EXCEPTION 'Links must start with https:// or http:// and have no spaces'; END IF;
    ELSIF _key IN ('additional_websites','other_socials') THEN
      IF EXISTS (SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(_changes->_key) = 'array' THEN _changes->_key ELSE '[]'::jsonb END) v WHERE NOT public.portal_valid_url(v))
        THEN RAISE EXCEPTION 'Links must start with https:// or http:// and have no spaces'; END IF;
    ELSIF _key IN ('phone','whatsapp') THEN
      IF NOT public.portal_valid_phone(_changes->>_key) THEN RAISE EXCEPTION 'Numbers may only contain digits, spaces, +, ( ) and -'; END IF;
    ELSIF _key IN ('additional_phones','additional_whatsapps') THEN
      IF EXISTS (SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(_changes->_key) = 'array' THEN _changes->_key ELSE '[]'::jsonb END) v WHERE NOT public.portal_valid_phone(v))
        THEN RAISE EXCEPTION 'Numbers may only contain digits, spaces, +, ( ) and -'; END IF;
    END IF;
  END LOOP;
  IF _changes ? 'description' AND length(coalesce(_changes->>'description', '')) > 600 THEN RAISE EXCEPTION 'Description is limited to 600 characters'; END IF;
  IF _changes ? 'long_description' AND length(coalesce(_changes->>'long_description', '')) > 4000 THEN RAISE EXCEPTION 'Long description is limited to 4000 characters'; END IF;

  IF EXISTS (
    SELECT 1 FROM (VALUES
        ('additional_phones','additional_phone_labels'),
        ('additional_whatsapps','additional_whatsapp_labels'),
        ('additional_websites','additional_website_labels'),
        ('other_socials','other_socials_labels')) AS pr(v, l)
    WHERE (_changes ? pr.v OR _changes ? pr.l)
      AND (NOT (_changes ? pr.v AND _changes ? pr.l)
           OR (CASE WHEN jsonb_typeof(_changes->pr.v) = 'array' THEN jsonb_array_length(_changes->pr.v) ELSE 0 END)
           <> (CASE WHEN jsonb_typeof(_changes->pr.l) = 'array' THEN jsonb_array_length(_changes->pr.l) ELSE 0 END))
  ) THEN RAISE EXCEPTION 'Each extra contact needs its own label slot'; END IF;

  SELECT * INTO _after FROM jsonb_populate_record(
    (SELECT l FROM public.listings l WHERE id = _listing_id), _changes);
  UPDATE public.listings SET
    description = _after.description, long_description = _after.long_description,
    opening_hours = _after.opening_hours, opening_hours_label = _after.opening_hours_label,
    additional_hours = _after.additional_hours, special_hours_label = _after.special_hours_label,
    special_open_hours = _after.special_open_hours,
    phone = _after.phone, phone_label = _after.phone_label,
    additional_phones = coalesce(_after.additional_phones, '{}'), additional_phone_labels = coalesce(_after.additional_phone_labels, '{}'),
    whatsapp = _after.whatsapp, whatsapp_label = _after.whatsapp_label,
    additional_whatsapps = coalesce(_after.additional_whatsapps, '{}'), additional_whatsapp_labels = coalesce(_after.additional_whatsapp_labels, '{}'),
    website = _after.website, website_label = _after.website_label,
    additional_websites = coalesce(_after.additional_websites, '{}'), additional_website_labels = coalesce(_after.additional_website_labels, '{}'),
    facebook = _after.facebook, instagram = _after.instagram,
    other_socials = coalesce(_after.other_socials, '{}'), other_socials_labels = coalesce(_after.other_socials_labels, '{}')
  WHERE id = _listing_id;
  SELECT * INTO _after FROM public.listings WHERE id = _listing_id;
  FOR _key IN SELECT jsonb_object_keys(_changes) LOOP
    _old := _before -> _key; _new := to_jsonb(_after) -> _key;
    IF _old IS DISTINCT FROM _new THEN
      INSERT INTO public.listing_edit_log (listing_id, user_id, field, old_value, new_value, source)
      VALUES (_listing_id, auth.uid(), _key, _old, _new, 'instant');
    END IF;
  END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.save_managed_listing(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_managed_listing(uuid, jsonb) TO authenticated;

-- 4. Approval fields
ALTER TABLE public.listing_edits_pending ADD COLUMN field_set text NOT NULL DEFAULT 'details'
  CHECK (field_set IN ('details', 'request'));
CREATE UNIQUE INDEX listing_edits_pending_one_open
  ON public.listing_edits_pending (listing_id, field_set)
  WHERE status IN ('pending', 'changes_requested');

DROP POLICY "Owners create own listing edits" ON public.listing_edits_pending;
DROP POLICY "Owners update own pending listing edits" ON public.listing_edits_pending;

CREATE OR REPLACE FUNCTION public.request_listing_edit(_listing_id uuid, _field_set text, _payload jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid; _k text;
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF jsonb_typeof(_payload) <> 'object' THEN RAISE EXCEPTION 'Invalid request'; END IF;
  IF _field_set = 'details' THEN
    IF (SELECT count(*) FROM jsonb_object_keys(_payload)) = 0 THEN RAISE EXCEPTION 'Nothing to change'; END IF;
    FOR _k IN SELECT jsonb_object_keys(_payload) LOOP
      IF NOT _k = ANY(ARRAY['title','email','additional_emails','additional_email_labels','email_label','location','google_maps_link'])
        THEN RAISE EXCEPTION 'Field % cannot be requested', _k; END IF;
    END LOOP;
  ELSIF _field_set = 'request' THEN
    IF btrim(coalesce(_payload->>'message','')) = '' OR (SELECT count(*) FROM jsonb_object_keys(_payload)) <> 1
      THEN RAISE EXCEPTION 'Write what you would like changed'; END IF;
  ELSE RAISE EXCEPTION 'Unknown field set'; END IF;

  SELECT id INTO _id FROM public.listing_edits_pending
   WHERE listing_id = _listing_id AND field_set = _field_set
     AND status IN ('pending','changes_requested') FOR UPDATE;
  IF FOUND THEN
    UPDATE public.listing_edits_pending
       SET payload = _payload, status = 'pending', owner_id = auth.uid(), created_at = now()
     WHERE id = _id;
  ELSE
    INSERT INTO public.listing_edits_pending (listing_id, owner_id, payload, status, field_set)
    VALUES (_listing_id, auth.uid(), _payload, 'pending', _field_set) RETURNING id INTO _id;
  END IF;
  RETURN _id;
END $$;
REVOKE EXECUTE ON FUNCTION public.request_listing_edit(uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_listing_edit(uuid, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.my_listing_edit_requests(_listing_id uuid)
RETURNS SETOF public.listing_edits_pending LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.listing_edits_pending
   WHERE listing_id = _listing_id AND status IN ('pending','changes_requested')
     AND public.business_can_manage(_listing_id)
$$;
REVOKE EXECUTE ON FUNCTION public.my_listing_edit_requests(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_listing_edit_requests(uuid) TO authenticated;

-- 6. Admin approve
CREATE OR REPLACE FUNCTION public.approve_listing_edit(_edit_id uuid, _admin_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e public.listing_edits_pending; _before jsonb; _after public.listings; _k text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO e FROM public.listing_edits_pending WHERE id = _edit_id FOR UPDATE;
  IF NOT FOUND OR e.status <> 'pending' THEN RAISE EXCEPTION 'Only pending edits can be approved'; END IF;
  IF e.field_set = 'details' THEN
    FOR _k IN SELECT jsonb_object_keys(e.payload) LOOP
      IF NOT _k = ANY(ARRAY['title','email','additional_emails','additional_email_labels','email_label','location','google_maps_link'])
        THEN RAISE EXCEPTION 'Field % cannot be approved', _k; END IF;
    END LOOP;
    SELECT to_jsonb(l) INTO _before FROM public.listings l WHERE id = e.listing_id FOR UPDATE;
    SELECT * INTO _after FROM jsonb_populate_record(
      (SELECT l FROM public.listings l WHERE id = e.listing_id), e.payload);
    UPDATE public.listings SET
      title = _after.title, email = _after.email, email_label = _after.email_label,
      additional_emails = coalesce(_after.additional_emails, '{}'), additional_email_labels = coalesce(_after.additional_email_labels, '{}'),
      location = _after.location, google_maps_link = _after.google_maps_link
    WHERE id = e.listing_id;
    SELECT * INTO _after FROM public.listings WHERE id = e.listing_id;
    FOR _k IN SELECT jsonb_object_keys(e.payload) LOOP
      IF (_before -> _k) IS DISTINCT FROM (to_jsonb(_after) -> _k) THEN
        INSERT INTO public.listing_edit_log (listing_id, user_id, field, old_value, new_value, source)
        VALUES (e.listing_id, e.owner_id, _k, _before -> _k, to_jsonb(_after) -> _k, 'approved');
      END IF;
    END LOOP;
  END IF;
  UPDATE public.listing_edits_pending
     SET status = 'approved', admin_note = _admin_note, resolved_at = now() WHERE id = _edit_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.approve_listing_edit(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_listing_edit(uuid, text) TO authenticated;

-- 7. Claimed listings
CREATE OR REPLACE FUNCTION public.claimed_listing_ids()
RETURNS TABLE(listing_id uuid) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT DISTINCT m.listing_id FROM public.listing_managers m WHERE public.has_role(auth.uid(), 'admin')
$$;
REVOKE EXECUTE ON FUNCTION public.claimed_listing_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claimed_listing_ids() TO authenticated;

-- 8. Proof documents
ALTER TABLE public.claim_requests ADD COLUMN proof_deleted_at timestamptz;
CREATE OR REPLACE FUNCTION public.mark_claim_proof_deleted(_claim_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  UPDATE public.claim_requests SET proof_deleted_at = now(), proof_files = '{}'
   WHERE id = _claim_id AND status IN ('approved', 'rejected');
  IF NOT FOUND THEN RAISE EXCEPTION 'Only decided claims can have documents removed'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.mark_claim_proof_deleted(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_claim_proof_deleted(uuid) TO authenticated;