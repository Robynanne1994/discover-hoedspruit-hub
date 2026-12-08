# Business Portal Step 1: Claiming and Admin Approval (hidden, web only)

Everything stays behind the off switch, which stays off. Only admins and testers can reach the new pages, and only on the web. The one change anyone can see is a "Claims" item in the admin menu on the web.

## What gets built

1. **Who can see it**: a testers list. Business pages open only when the switch is on, the visitor is an admin or the visitor is a tester. Everyone else, and the phone app always, gets the normal Not Found page.
2. **Several people per listing**: a managers list, filled only when an admin approves a claim.
3. **Claim page** (/business/claim): for signed-in visitors only. They search for a listing, pick it, and enter their name, role (Owner or Manager) and a note. That saves a **draft** claim. Then they add proof, at least one of these:
   - a 6-digit code sent to one of the listing's own email addresses, which they see masked, for example r***@zazu.co.za
   - a PDF, JPG or PNG up to 10 MB, stored privately
   Submit becomes available once proof exists, and submitting moves the claim to pending. Limits: one open claim (draft, pending or changes requested) per person per listing, codes for at most 5 different listings per person in 24 hours, and at most 5 codes per claim. A claim sends no push and creates no notification.
4. **My Claims** (/business/claims): the person's own claims, their status and the admin's note. A claim marked "changes requested" can take more proof and be resubmitted.
5. **Admin Claims** (/admin/claims): tabs for Pending, Changes Requested, Approved and Rejected. Drafts never appear. Each claim shows the listing, the claimant, whether the email was verified, the files (opened through short-lived private links) and the current managers. Each claim has Approve, Reject and Ask for Changes, each with a note. Managers can be removed. A **Testers** section at the bottom adds a tester by email or username and removes testers.

## Claim-code email wording (for your approval)

Subject: Your Hello Hoedspruit listing claim code

> Hello,
>
> Someone asked to claim the listing **{Listing name}** on Hello Hoedspruit and chose this email address to confirm it.
>
> Your code is:
>
> **{123456}**
>
> It expires in 10 minutes.
>
> If this was not you, you can ignore this email. Nothing will change on the listing.
>
> Hello Hoedspruit

It uses the same look as the app's existing code emails. Those emails stay unchanged.

## Note on point 7

The claims table does not currently link its user to the accounts table. As you asked, I'm leaving it as it is. The three new tables do link to accounts and are removed with them.

## Technical details

### Migration (not run until you approve)

```sql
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

-- Ten owner policies from 0042: swap the switch check only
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

-- 3. Claim fields, statuses and one-open-claim rule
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

-- A non-admin insert always starts as a clean draft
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

-- 4. Attach a proof file (owner only, own draft/changes_requested claim, own folder)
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

-- 5. Submit or resubmit (draft or changes_requested to pending, proof required)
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

-- 6. Claim codes (no client access; only the listing-claim-code function, via service role)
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

-- 7. Approve (admin only): approved + manager row + business_owner role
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

-- 8. Storage policies for the private claim-proof bucket ({user_id}/{claim_id}/file)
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
```

Reject and Ask for Changes are plain admin updates under the existing admin policy, setting the status, the note and, for reject, the resolved time. Removing a manager is an admin delete. Before running, I'll check that user_roles has the unique (user_id, role) rule the approve step relies on. email_verification_codes, the sign-up and email-change flows, and every existing template stay untouched.

### Bucket
"claim-proof" is created private through the storage tool, accepting PDF, JPG and PNG up to 10 MB.

### listing-claim-code function (new)
- It checks the caller is signed in and that business_access_allowed() is true for them.
- **send** (claim_id, email_index): the claim must be the caller's draft or changes-requested claim. The address is picked by its position among the listing's email and additional emails, so the full address never reaches the browser. The function returns only the masked address. It refuses a resend inside one minute, a sixth code for the claim, and a sixth different listing in the caller's 24-hour window, counted from listing_claim_codes joined to claims. It consumes earlier live codes for the claim, stores a hash with the same pepper and scheme as the sign-up code, sets a 10-minute expiry, and sends through the shared email sender with the wording above.
- **verify** (claim_id, code): it applies the six-attempt limit and the expiry. On a match it consumes the code and sets email_verified on the claim with service access.
- The existing account-email function and the templates file are unchanged. The new email is built inside the new function.

### Front end (new files, plus the route and menu additions)
- `src/lib/businessAccess.ts`: the access hook (business_access_allowed() plus isNativeApp()) and maskEmail, with tests.
- `src/components/business/BusinessGate.tsx`: shows NotFound while access is denied or the app is native.
- `src/pages/business/BusinessClaim.tsx` and `src/pages/business/BusinessClaims.tsx` (resubmit flow included).
- `src/pages/admin/AdminClaims.tsx`: claims tabs plus the Testers section. A tester is looked up by email or username through profiles, which admins can read.
- `src/App.tsx`: three routes. `src/pages/admin/AdminLayout.tsx`: the "Claims" item, hidden on native.

### Checks after building
- The switch is still false.
- A normal signed-in account gets Not Found on /business/claim.
- With native simulated, the /business pages show Not Found and Claims is hidden.
- As an admin: draft, code or file, submit, ask for changes, resubmit and approve.
- git shows only the files above changed.
