CREATE OR REPLACE FUNCTION public.listing_paid_up(_listing uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.listing_managers m
      JOIN public.business_subscriptions s
        ON s.listing_id = m.listing_id AND s.owner_id = m.user_id
     WHERE m.listing_id = _listing
       AND s.status IN ('active', 'cancelling')
       AND s.current_period_end IS NOT NULL
       AND s.current_period_end >= public.feature_today())
$$;

CREATE OR REPLACE FUNCTION public.listing_is_verified(_listing uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT public.business_features_enabled() AND public.listing_paid_up(_listing)
$$;

REVOKE ALL ON FUNCTION public.listing_paid_up(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.listing_is_verified(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.listing_is_verified(uuid) TO anon, authenticated;