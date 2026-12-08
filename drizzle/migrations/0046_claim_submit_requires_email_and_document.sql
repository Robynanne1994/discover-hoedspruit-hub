CREATE OR REPLACE FUNCTION public.submit_listing_claim(_claim_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.claim_requests;
  _has_email boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT public.business_access_allowed() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  SELECT * INTO c FROM public.claim_requests
   WHERE id = _claim_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Claim not found'; END IF;
  IF c.status NOT IN ('draft', 'changes_requested') THEN
    RAISE EXCEPTION 'Claim cannot be submitted';
  END IF;
  IF cardinality(c.proof_files) = 0 THEN
    RAISE EXCEPTION 'Upload a document before submitting';
  END IF;
  SELECT EXISTS (
    SELECT 1
    FROM public.listings l,
         unnest(array_prepend(l.email, coalesce(l.additional_emails, '{}'))) AS e
    WHERE l.id = c.listing_id
      AND lower(btrim(coalesce(e, ''))) ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  ) INTO _has_email;
  IF _has_email AND NOT c.email_verified THEN
    RAISE EXCEPTION 'Verify the listing email before submitting';
  END IF;
  UPDATE public.claim_requests SET status = 'pending' WHERE id = _claim_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.submit_listing_claim(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_listing_claim(uuid) TO authenticated;