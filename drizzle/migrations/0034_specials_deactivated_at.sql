ALTER TABLE public.specials ADD COLUMN IF NOT EXISTS deactivated_at timestamptz;
UPDATE public.specials SET deactivated_at = updated_at WHERE (is_active = false OR is_done = true) AND deactivated_at IS NULL;

CREATE OR REPLACE FUNCTION public.specials_track_deactivated()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (NEW.is_active = false OR COALESCE(NEW.is_done,false)) THEN
    IF TG_OP = 'INSERT' OR (OLD.is_active = true AND NOT COALESCE(OLD.is_done,false)) THEN
      NEW.deactivated_at := now();
    END IF;
  ELSE
    NEW.deactivated_at := NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS zzz_specials_deactivated_at ON public.specials;
CREATE TRIGGER zzz_specials_deactivated_at BEFORE INSERT OR UPDATE ON public.specials
FOR EACH ROW EXECUTE FUNCTION public.specials_track_deactivated();

CREATE OR REPLACE FUNCTION public.my_recently_ended_specials()
RETURNS SETOF public.specials LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.* FROM public.specials s
  WHERE s.is_active = false AND s.deactivated_at > now() - interval '3 months'
    AND EXISTS (SELECT 1 FROM public.favourites f WHERE f.user_id = auth.uid() AND f.item_type = 'special' AND f.item_id::text = s.id::text)
$$;
REVOKE EXECUTE ON FUNCTION public.my_recently_ended_specials() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_recently_ended_specials() TO authenticated;