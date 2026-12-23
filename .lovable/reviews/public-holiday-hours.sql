-- General hours a business keeps on any South African public holiday.
-- Additive: nullable, no backfill, so every existing listing stays blank.
ALTER TABLE public.listings ADD COLUMN public_holiday_hours text;
COMMENT ON COLUMN public.listings.public_holiday_hours IS 'Hours on any SA public holiday: Closed, Normal Hours, Always Open, By Appointment or HH:MM - HH:MM; one value per set of hours joined with ||. Blank = not set.';

-- Portal save: same function as 0054 plus public_holiday_hours as an instant field.
CREATE OR REPLACE FUNCTION public.save_managed_listing(_listing_id uuid, _changes jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _allowed text[] := ARRAY[
    'long_description',
    'opening_hours','opening_hours_label','additional_hours','special_hours_label','special_open_hours','public_holiday_hours',
    'contact_emails','contact_email_labels',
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
    IF _key IN ('contact_emails','contact_email_labels') THEN
      IF jsonb_typeof(_changes->_key) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Contact emails and labels must be lists'; END IF;
      IF EXISTS (SELECT 1 FROM jsonb_array_elements(_changes->_key) v WHERE jsonb_typeof(v) IS DISTINCT FROM 'string') THEN RAISE EXCEPTION 'Contact emails and labels must contain text'; END IF;
      IF _key = 'contact_emails' AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(_changes->_key) v WHERE length(v) > 254 OR v !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') THEN RAISE EXCEPTION 'Enter a valid email address'; END IF;
    ELSIF _key = 'public_holiday_hours' THEN
      IF jsonb_typeof(_changes->_key) NOT IN ('string','null')
        OR coalesce(_changes->>_key, '') !~ '^((Closed|Normal Hours|Always Open|By Appointment|[0-2][0-9]:[0-5][0-9] - [0-2][0-9]:[0-5][0-9](, [0-2][0-9]:[0-5][0-9] - [0-2][0-9]:[0-5][0-9])*)?(\|\||$))*$'
        OR length(coalesce(_changes->>_key, '')) > 500
      THEN RAISE EXCEPTION 'Public holiday hours could not be read'; END IF;
    ELSIF _key IN ('website','facebook','instagram') THEN
      IF NOT public.portal_valid_url(_changes->>_key) THEN RAISE EXCEPTION 'Links must start with https:// or http:// and have no spaces'; END IF;
    ELSIF _key IN ('additional_websites','other_socials') THEN
      IF EXISTS (SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(_changes->_key) = 'array' THEN _changes->_key ELSE '[]'::jsonb END) v WHERE NOT public.portal_valid_url(v)) THEN RAISE EXCEPTION 'Links must start with https:// or http:// and have no spaces'; END IF;
    ELSIF _key IN ('phone','whatsapp') THEN
      IF NOT public.portal_valid_phone(_changes->>_key) THEN RAISE EXCEPTION 'Numbers may only contain digits, spaces, +, ( ) and -'; END IF;
    ELSIF _key IN ('additional_phones','additional_whatsapps') THEN
      IF EXISTS (SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(_changes->_key) = 'array' THEN _changes->_key ELSE '[]'::jsonb END) v WHERE NOT public.portal_valid_phone(v)) THEN RAISE EXCEPTION 'Numbers may only contain digits, spaces, +, ( ) and -'; END IF;
    END IF;
  END LOOP;
  IF _changes ? 'long_description' AND length(coalesce(_changes->>'long_description', '')) > 4000 THEN RAISE EXCEPTION 'Long description is limited to 4000 characters'; END IF;
  IF EXISTS (
    SELECT 1 FROM (VALUES
      ('contact_emails','contact_email_labels'),
      ('additional_phones','additional_phone_labels'),
      ('additional_whatsapps','additional_whatsapp_labels'),
      ('additional_websites','additional_website_labels'),
      ('other_socials','other_socials_labels')) AS pr(v, l)
    WHERE (_changes ? pr.v OR _changes ? pr.l)
      AND (NOT (_changes ? pr.v AND _changes ? pr.l)
        OR (CASE WHEN jsonb_typeof(_changes->pr.v) = 'array' THEN jsonb_array_length(_changes->pr.v) ELSE 0 END)
        <> (CASE WHEN jsonb_typeof(_changes->pr.l) = 'array' THEN jsonb_array_length(_changes->pr.l) ELSE 0 END))
  ) THEN RAISE EXCEPTION 'Each extra contact needs its own label slot'; END IF;
  SELECT * INTO _after FROM jsonb_populate_record((SELECT l FROM public.listings l WHERE id = _listing_id), _changes);
  UPDATE public.listings SET
    long_description = _after.long_description,
    opening_hours = _after.opening_hours, opening_hours_label = _after.opening_hours_label,
    additional_hours = _after.additional_hours, special_hours_label = _after.special_hours_label,
    special_open_hours = _after.special_open_hours,
    public_holiday_hours = nullif(_after.public_holiday_hours, ''),
    contact_emails = _after.contact_emails, contact_email_labels = _after.contact_email_labels,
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
END $function$;
