-- 1. Testers and access check
CREATE TABLE public.business_testers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_testers TO authenticated;
GRANT ALL ON public.business_testers TO service_role;
ALTER TABLE public.business_testers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage business testers" ON public.business_testers
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.business_access_allowed()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.business_features_enabled()
      OR (auth.uid() IS NOT NULL AND (
            public.has_role(auth.uid(), 'admin')
         OR EXISTS (SELECT 1 FROM public.business_testers t WHERE t.user_id = auth.uid())))
$$;
GRANT EXECUTE ON FUNCTION public.business_access_allowed() TO anon, authenticated, service_role;

ALTER POLICY "Owners insert own account" ON public.business_accounts
  WITH CHECK (auth.uid() = user_id AND public.business_access_allowed());
ALTER POLICY "Owners create own claims" ON public.claim_requests
  WITH CHECK (auth.uid() = user_id AND public.business_access_allowed());
ALTER POLICY "Owners create own listing edits" ON public.listing_edits_pending
  WITH CHECK (auth.uid() = owner_id AND public.business_access_allowed());
ALTER POLICY "Owners create own events pending" ON public.events_pending
  WITH CHECK (auth.uid() = owner_id AND public.business_access_allowed());
ALTER POLICY "Owners create own specials pending" ON public.specials_pending
  WITH CHECK (auth.uid() = owner_id AND public.business_access_allowed());
ALTER POLICY "Owners create own feature requests" ON public.feature_requests
  WITH CHECK (auth.uid() = owner_id AND public.business_access_allowed());
ALTER POLICY "Owners update own account" ON public.business_accounts
  USING (auth.uid() = user_id AND public.business_access_allowed())
  WITH CHECK (auth.uid() = user_id AND public.business_access_allowed());
ALTER POLICY "Owners update own pending listing edits" ON public.listing_edits_pending
  USING (auth.uid() = owner_id AND status = 'pending' AND public.business_access_allowed())
  WITH CHECK (auth.uid() = owner_id AND status = 'pending' AND public.business_access_allowed());
ALTER POLICY "Owners update own pending events" ON public.events_pending
  USING (auth.uid() = owner_id AND status = 'pending' AND public.business_access_allowed())
  WITH CHECK (auth.uid() = owner_id AND status = 'pending' AND public.business_access_allowed());
ALTER POLICY "Owners update own pending specials" ON public.specials_pending
  USING (auth.uid() = owner_id AND status = 'pending' AND public.business_access_allowed())
  WITH CHECK (auth.uid() = owner_id AND status = 'pending' AND public.business_access_allowed());

-- 2. Managers
CREATE TABLE public.listing_managers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_by uuid,
  claim_id uuid REFERENCES public.claim_requests(id) ON DELETE SET NULL,
  UNIQUE (listing_id, user_id)
);
CREATE INDEX idx_listing_managers_user ON public.listing_managers (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listing_managers TO authenticated;
GRANT ALL ON public.listing_managers TO service_role;
ALTER TABLE public.listing_managers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Managers view own rows" ON public.listing_managers
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage listing managers" ON public.listing_managers
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 3. Claim fields
ALTER TABLE public.claim_requests
  ADD COLUMN claimant_name text,
  ADD COLUMN claimant_role text,
  ADD COLUMN email_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN proof_files text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.claim_requests ADD CONSTRAINT claim_requests_claimant_role_check
  CHECK (claimant_role IS NULL OR claimant_role IN ('owner', 'manager'));
CREATE UNIQUE INDEX claim_requests_one_open_per_listing
  ON public.claim_requests (user_id, listing_id)
  WHERE status IN ('draft', 'pending', 'changes_requested');

CREATE OR REPLACE FUNCTION public.protect_claim_request_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.status := 'draft';
    NEW.email_verified := false;
    NEW.proof_files := '{}';
    NEW.admin_note := NULL;
    NEW.resolved_at := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_claim_request_insert
  BEFORE INSERT ON public.claim_requests
  FOR EACH ROW EXECUTE FUNCTION public.protect_claim_request_insert();

-- 4. Attach proof
CREATE OR REPLACE FUNCTION public.add_claim_proof_file(_claim_id uuid, _path text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.business_access_allowed() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF _path IS NULL OR _path NOT LIKE auth.uid()::text || '/' || _claim_id::text || '/%'
     OR _path LIKE '%..%' THEN
    RAISE EXCEPTION 'Invalid file path';
  END IF;
  UPDATE public.claim_requests
     SET proof_files = array_append(proof_files, _path)
   WHERE id = _claim_id AND user_id = auth.uid()
     AND status IN ('draft', 'changes_requested')
     AND NOT (_path = ANY (proof_files));
  IF NOT FOUND AND NOT EXISTS (
    SELECT 1 FROM public.claim_requests
     WHERE id = _claim_id AND user_id = auth.uid()
       AND status IN ('draft', 'changes_requested')) THEN
    RAISE EXCEPTION 'Claim cannot take proof';
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.add_claim_proof_file(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_claim_proof_file(uuid, text) TO authenticated;

-- 5. Submit
CREATE OR REPLACE FUNCTION public.submit_listing_claim(_claim_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.claim_requests;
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
  IF NOT c.email_verified AND cardinality(c.proof_files) = 0 THEN
    RAISE EXCEPTION 'Add proof before submitting';
  END IF;
  UPDATE public.claim_requests SET status = 'pending' WHERE id = _claim_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.submit_listing_claim(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_listing_claim(uuid) TO authenticated;

-- 6. Claim codes
CREATE TABLE public.listing_claim_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL REFERENCES public.claim_requests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  last_sent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_listing_claim_codes_claim ON public.listing_claim_codes (claim_id, created_at DESC);
CREATE INDEX idx_listing_claim_codes_user ON public.listing_claim_codes (user_id, created_at DESC);
REVOKE ALL ON public.listing_claim_codes FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.listing_claim_codes TO service_role;
ALTER TABLE public.listing_claim_codes ENABLE ROW LEVEL SECURITY;

-- 7. Approve
CREATE OR REPLACE FUNCTION public.approve_listing_claim(_claim_id uuid, _admin_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.claim_requests;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO c FROM public.claim_requests WHERE id = _claim_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Claim not found'; END IF;
  IF c.status <> 'pending' THEN RAISE EXCEPTION 'Only pending claims can be approved'; END IF;
  UPDATE public.claim_requests
     SET status = 'approved', admin_note = _admin_note, resolved_at = now()
   WHERE id = _claim_id;
  INSERT INTO public.listing_managers (listing_id, user_id, approved_by, claim_id)
  VALUES (c.listing_id, c.user_id, auth.uid(), c.id)
  ON CONFLICT (listing_id, user_id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (c.user_id, 'business_owner')
  ON CONFLICT DO NOTHING;
END $$;
REVOKE EXECUTE ON FUNCTION public.approve_listing_claim(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_listing_claim(uuid, text) TO authenticated, service_role;

-- 8. Storage policies
CREATE POLICY "Claimants upload own proof" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'claim-proof'
              AND (storage.foldername(name))[1] = auth.uid()::text
              AND EXISTS (SELECT 1 FROM public.claim_requests c
                           WHERE c.id::text = (storage.foldername(name))[2]
                             AND c.user_id = auth.uid()
                             AND c.status IN ('draft', 'changes_requested'))
              AND public.business_access_allowed());
CREATE POLICY "Claimants and admins read proof" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'claim-proof'
         AND ((storage.foldername(name))[1] = auth.uid()::text
              OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Admins delete proof" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'claim-proof' AND public.has_role(auth.uid(), 'admin'));