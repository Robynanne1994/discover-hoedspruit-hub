# Business Portal Step 1: Claiming and Admin Approval (hidden, web only)

Everything stays behind the off switch, which stays off. Only admins and people on a new testers list can reach the new pages, on the web only. The single visible change for anyone is a "Claims" item in the admin menu on the web.

## What gets built

1. **Who can see it**: a testers list, managed by admins. The business pages open only when the switch is on, the visitor is an admin, or the visitor is a tester. Everyone else, and the phone app always, gets the normal Not Found page.
2. **Several people per listing**: a managers list linking people to listings, filled only when an admin approves a claim.
3. **Claim page** (/business/claim): signed in only. Search a listing by name, pick it, enter name, role (Owner or Manager) and a note. Give proof by at least one of:
   - a 6-digit code sent to one of the listing's own email addresses, shown masked (r***@zazu.co.za), with the same expiry, attempt limit and one-minute resend wait as sign-up codes
   - a PDF, JPG or PNG file up to 10 MB, stored privately
   Only one open claim per person per listing. No push and no notification row.
4. **My claims page** (/business/claims): the person's own claims and their status.
5. **Admin Claims page** (/admin/claims): tabs by status. Each claim shows the listing, claimant, whether the email code was verified, the files (opened through short-lived private links) and anyone already managing the listing. Approve, Reject and Ask for Changes, each with an admin note. A Remove control for current managers.

## Technical details

### Migration (shown in full below, not run until you approve)

```sql
-- Testers
CREATE TABLE public.business_testers (
  user_id uuid PRIMARY KEY,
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

-- The ten owner policies from 0042: swap the switch check only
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

-- Managers
CREATE TABLE public.listing_managers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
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

-- Claim fields
ALTER TABLE public.claim_requests
  ADD COLUMN claimant_name text,
  ADD COLUMN claimant_role text,
  ADD COLUMN email_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN proof_files text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.claim_requests ADD CONSTRAINT claim_requests_claimant_role_check
  CHECK (claimant_role IS NULL OR claimant_role IN ('owner', 'manager'));
CREATE UNIQUE INDEX claim_requests_one_open_per_listing
  ON public.claim_requests (user_id, listing_id)
  WHERE status IN ('pending', 'changes_requested');

-- Claimants may not mark their own email as verified or change status
CREATE OR REPLACE FUNCTION public.protect_claim_request_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.status := 'pending';
    NEW.email_verified := false;
    NEW.admin_note := NULL;
    NEW.resolved_at := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_claim_request_fields
  BEFORE INSERT ON public.claim_requests
  FOR EACH ROW EXECUTE FUNCTION public.protect_claim_request_fields();

-- Email code purpose
ALTER TABLE public.email_verification_codes DROP CONSTRAINT email_verification_codes_purpose_check;
ALTER TABLE public.email_verification_codes ADD CONSTRAINT email_verification_codes_purpose_check
  CHECK (purpose IN ('signup', 'email_change', 'listing_claim'));

-- Admin actions
CREATE OR REPLACE FUNCTION public.approve_listing_claim(_claim_id uuid, _admin_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.claim_requests;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO c FROM public.claim_requests WHERE id = _claim_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Claim not found'; END IF;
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

-- Storage policies for the private claim-proof bucket ({user_id}/{claim_id}/file)
CREATE POLICY "Claimants upload own proof" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'claim-proof'
              AND (storage.foldername(name))[1] = auth.uid()::text
              AND public.business_access_allowed());
CREATE POLICY "Claimants and admins read proof" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'claim-proof'
         AND ((storage.foldername(name))[1] = auth.uid()::text
              OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Admins delete proof" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'claim-proof' AND public.has_role(auth.uid(), 'admin'));
```

Reject, Ask for Changes and Remove Manager use the existing admin policies directly. The bucket "claim-proof" is created private through the storage tool, limited to PDF, JPG and PNG at 10 MB. I'll first confirm the sign-up code flow has a unique row per user and purpose so no new constraint is needed.

### Email code
A new backend function, listing-claim-code, with two actions, send and verify. It checks access, confirms the chosen address is one of the listing's own emails, picks it by its position so the full address never reaches the browser, and reuses the hashing, ten-minute expiry, six attempts and one-minute resend wait from the sign-up code. It sends through the existing shared email sender with its own new claim-code email. Existing templates and the sign-up function stay unchanged. Verify marks the claim's email as verified using admin access.

### Front end (new files, plus two small route and menu additions)
- `src/lib/businessAccess.ts`: a hook that calls business_access_allowed() and checks isNativeApp(), plus maskEmail, with tests.
- `src/components/business/BusinessGate.tsx`: shows NotFound while access is denied or the device is native.
- `src/pages/business/BusinessClaim.tsx` and `src/pages/business/BusinessClaims.tsx`.
- `src/pages/admin/AdminClaims.tsx`.
- `src/App.tsx`: three new routes. `src/pages/admin/AdminLayout.tsx`: a "Claims" menu item, hidden on native.
- The claim flow creates the claim row first, so proof uploads have their folder. The email code then attaches to it.

### Checks after building
Confirm the switch is still false, then sign in as a normal account to confirm /business/claim shows Not Found. Simulate native to confirm the business pages hide. Sign in as an admin to walk through a claim and approval. Confirm with git that only the files listed above changed.
