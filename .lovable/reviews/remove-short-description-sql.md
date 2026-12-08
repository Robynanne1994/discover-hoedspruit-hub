# Short description removal: SQL to run

Three changes to save_managed_listing: 'description' leaves the allowed list, its 600-character check is removed, and the save no longer writes the description column. Everything else is unchanged.

```sql
CREATE OR REPLACE FUNCTION public.save_managed_listing(_listing_id uuid, _changes jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _allowed text[] := ARRAY[
    'long_description',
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
    long_description = _after.long_description,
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
```
