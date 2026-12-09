CREATE OR REPLACE FUNCTION public.enforce_occasion_expiry()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.show_until IS NOT NULL
    AND NEW.show_until < (now() AT TIME ZONE 'Africa/Johannesburg')::date THEN
    NEW.is_active := false;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER occasions_enforce_expiry
BEFORE INSERT OR UPDATE ON public.occasions
FOR EACH ROW EXECUTE FUNCTION public.enforce_occasion_expiry();

CREATE OR REPLACE FUNCTION public.deactivate_expired_occasions()
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH expired AS (
    UPDATE public.occasions
    SET is_active = false
    WHERE is_active = true
      AND show_until IS NOT NULL
      AND show_until < (now() AT TIME ZONE 'Africa/Johannesburg')::date
    RETURNING id
  )
  SELECT count(*)::integer FROM expired;
$$;

REVOKE EXECUTE ON FUNCTION public.deactivate_expired_occasions() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deactivate_expired_occasions() TO service_role;

UPDATE public.occasions
SET is_active = false
WHERE is_active = true
  AND show_until IS NOT NULL
  AND show_until < (now() AT TIME ZONE 'Africa/Johannesburg')::date;

DROP POLICY "Active occasions are public" ON public.occasions;
CREATE POLICY "Active occasions are public" ON public.occasions
FOR SELECT TO anon
USING (
  is_active
  AND (show_until IS NULL OR show_until >= (now() AT TIME ZONE 'Africa/Johannesburg')::date)
);

DROP POLICY "Active occasions or admins" ON public.occasions;
CREATE POLICY "Active occasions or admins" ON public.occasions
FOR SELECT TO authenticated
USING (
  (
    is_active
    AND (show_until IS NULL OR show_until >= (now() AT TIME ZONE 'Africa/Johannesburg')::date)
  )
  OR public.has_role(auth.uid(), 'admin')
);

SELECT cron.schedule(
  'occasion-expiry-daily',
  '0 22 * * *',
  $$SELECT public.deactivate_expired_occasions();$$
);