CREATE OR REPLACE FUNCTION public.verified_listing_ids(_listings uuid[])
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT DISTINCT m.listing_id
    FROM public.listing_managers m
    JOIN public.business_subscriptions s
      ON s.listing_id = m.listing_id AND s.owner_id = m.user_id
   WHERE public.business_features_enabled()
     AND m.listing_id = ANY (_listings)
     AND s.status IN ('active', 'cancelling')
     AND s.current_period_end IS NOT NULL
     AND s.current_period_end >= public.feature_today()
$$;

REVOKE ALL ON FUNCTION public.verified_listing_ids(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verified_listing_ids(uuid[]) TO anon, authenticated;