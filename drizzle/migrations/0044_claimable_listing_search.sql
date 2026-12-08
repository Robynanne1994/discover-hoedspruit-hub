CREATE OR REPLACE FUNCTION public.search_claimable_listings(_term text)
RETURNS TABLE(id uuid, title text, is_active boolean, location text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _include_hidden boolean;
  _clean text := btrim(replace(replace(coalesce(_term, ''), '%', ''), '_', ''));
BEGIN
  IF NOT public.business_access_allowed() THEN
    RETURN;
  END IF;

  IF length(_clean) < 2 THEN
    RETURN;
  END IF;

  _include_hidden := _uid IS NOT NULL AND (
       public.has_role(_uid, 'admin')
    OR EXISTS (SELECT 1 FROM public.business_testers t WHERE t.user_id = _uid)
  );

  RETURN QUERY
    SELECT l.id, l.title, l.is_active, l.location
    FROM public.listings l
    WHERE l.title ILIKE '%' || _clean || '%'
      AND (l.is_active OR _include_hidden)
    ORDER BY l.title
    LIMIT 10;
END
$$;

REVOKE EXECUTE ON FUNCTION public.search_claimable_listings(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.search_claimable_listings(text) TO authenticated, service_role;