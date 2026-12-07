CREATE OR REPLACE FUNCTION public.get_listing_favourite_count(_listing_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(DISTINCT f.user_id)::integer
  FROM public.favourites f
  WHERE f.item_type = 'listing'
    AND f.item_id = _listing_id
    AND EXISTS (SELECT 1 FROM public.listings l WHERE l.id = _listing_id AND l.is_active = true);
$$;
REVOKE ALL ON FUNCTION public.get_listing_favourite_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_listing_favourite_count(uuid) TO anon, authenticated, service_role;