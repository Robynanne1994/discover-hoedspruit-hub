# Business features lock-down: proposed migration (not run yet)

Checked against the live database: all three test rows exist, the switch row does not, and the owner policies below match what is live today (same names and roles kept).

```sql
-- 1. Off switch
INSERT INTO public.site_content (section, content)
SELECT 'business-features', '{"enabled": false}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM public.site_content WHERE section = 'business-features');

CREATE OR REPLACE FUNCTION public.business_features_enabled()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT (content->>'enabled')::boolean FROM public.site_content
                   WHERE section = 'business-features' LIMIT 1), false) IS TRUE
$$;
GRANT EXECUTE ON FUNCTION public.business_features_enabled() TO anon, authenticated, service_role;

-- 2. Close the role function
REVOKE EXECUTE ON FUNCTION public.claim_business_owner_role() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_business_owner_role() TO service_role;

-- 3. Protect subscription_status
CREATE OR REPLACE FUNCTION public.protect_business_subscription_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.subscription_status := 'inactive';
    ELSE
      NEW.subscription_status := OLD.subscription_status;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_business_subscription_status ON public.business_accounts;
CREATE TRIGGER protect_business_subscription_status
  BEFORE INSERT OR UPDATE ON public.business_accounts
  FOR EACH ROW EXECUTE FUNCTION public.protect_business_subscription_status();

-- 4. Owner INSERT / UPDATE policies require the switch
ALTER POLICY "Owners insert own account" ON public.business_accounts
  WITH CHECK (auth.uid() = user_id AND public.business_features_enabled());
ALTER POLICY "Owners create own claims" ON public.claim_requests
  WITH CHECK (auth.uid() = user_id AND public.business_features_enabled());
ALTER POLICY "Owners create own listing edits" ON public.listing_edits_pending
  WITH CHECK (auth.uid() = owner_id AND public.business_features_enabled());
ALTER POLICY "Owners create own events pending" ON public.events_pending
  WITH CHECK (auth.uid() = owner_id AND public.business_features_enabled());
ALTER POLICY "Owners create own specials pending" ON public.specials_pending
  WITH CHECK (auth.uid() = owner_id AND public.business_features_enabled());
ALTER POLICY "Owners create own feature requests" ON public.feature_requests
  WITH CHECK (auth.uid() = owner_id AND public.business_features_enabled());

ALTER POLICY "Owners update own account" ON public.business_accounts
  USING (auth.uid() = user_id AND public.business_features_enabled())
  WITH CHECK (auth.uid() = user_id AND public.business_features_enabled());
ALTER POLICY "Owners update own pending listing edits" ON public.listing_edits_pending
  USING (auth.uid() = owner_id AND status = 'pending' AND public.business_features_enabled())
  WITH CHECK (auth.uid() = owner_id AND status = 'pending' AND public.business_features_enabled());
ALTER POLICY "Owners update own pending events" ON public.events_pending
  USING (auth.uid() = owner_id AND status = 'pending' AND public.business_features_enabled())
  WITH CHECK (auth.uid() = owner_id AND status = 'pending' AND public.business_features_enabled());
ALTER POLICY "Owners update own pending specials" ON public.specials_pending
  USING (auth.uid() = owner_id AND status = 'pending' AND public.business_features_enabled())
  WITH CHECK (auth.uid() = owner_id AND status = 'pending' AND public.business_features_enabled());

-- 5. Remove the three test rows only
DELETE FROM public.business_accounts WHERE id IN
  ('af8c0dd4-68a8-4337-8eea-ca477e2a2936', '48431b29-89f8-486b-a755-ca9c29ba934f');
DELETE FROM public.claim_requests WHERE id = '11f5a5ad-5bb6-40fa-a783-a5cbf6e73135';
```

Notes: select and admin policies are untouched. Service-role edge functions bypass these policies, so they keep working. The owner update policy on business accounts had no separate check before; it now carries the same rule on both sides.
