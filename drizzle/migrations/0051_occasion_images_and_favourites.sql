ALTER TABLE public.occasions
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS detail_image_url text,
  ADD COLUMN IF NOT EXISTS homepage_image_url text,
  ADD COLUMN IF NOT EXISTS saved_image_url text,
  ADD COLUMN IF NOT EXISTS search_image_url text,
  ADD COLUMN IF NOT EXISTS poster_image_url text,
  ADD COLUMN IF NOT EXISTS gallery_images text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS auto_activate_on_image boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS linked_listing_id uuid REFERENCES public.listings(id) ON DELETE SET NULL;

UPDATE public.occasions o
SET linked_listing_id = l.id
FROM public.listings l
WHERE o.linked_listing_id IS NULL
  AND NULLIF(btrim(o.linked_listing), '') IS NOT NULL
  AND lower(btrim(l.title)) = lower(btrim(o.linked_listing));

CREATE OR REPLACE FUNCTION public.apply_content_activation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_fields text[];
  v_old_has_image boolean := false;
  v_new_has_image boolean := false;
  v_field text;
BEGIN
  v_fields := CASE TG_TABLE_NAME
    WHEN 'listings' THEN ARRAY['image_url','detail_image_url','card_image_url','homepage_image_url','saved_image_url','search_image_url']
    WHEN 'events' THEN ARRAY['image_url','poster_image_url','detail_image_url','homepage_image_url','saved_image_url','search_image_url']
    WHEN 'occasions' THEN ARRAY['image_url','poster_image_url','detail_image_url','homepage_image_url','saved_image_url','search_image_url']
    WHEN 'specials' THEN ARRAY['image_url','detail_image_url','homepage_image_url','saved_image_url','featured_image_url','search_image_url']
    WHEN 'bush_telegraph_resources' THEN ARRAY['image_url','detail_image_url','homepage_image_url','saved_image_url','search_image_url']
    ELSE ARRAY[]::text[]
  END;

  FOREACH v_field IN ARRAY v_fields LOOP
    IF NULLIF(btrim(to_jsonb(NEW) ->> v_field), '') IS NOT NULL THEN
      v_new_has_image := true;
      EXIT;
    END IF;
  END LOOP;

  IF TG_OP = 'UPDATE' THEN
    FOREACH v_field IN ARRAY v_fields LOOP
      IF NULLIF(btrim(to_jsonb(OLD) ->> v_field), '') IS NOT NULL THEN
        v_old_has_image := true;
        EXIT;
      END IF;
    END LOOP;
  END IF;

  NEW.is_active := COALESCE(NEW.is_active, true);
  NEW.auto_activate_on_image := COALESCE(NEW.auto_activate_on_image, false);

  IF NOT v_new_has_image THEN
    IF NEW.is_active THEN
      NEW.auto_activate_on_image := true;
    END IF;
    NEW.is_active := false;
    RETURN NEW;
  END IF;

  IF NEW.is_active THEN
    NEW.auto_activate_on_image := false;
  ELSIF TG_OP = 'UPDATE'
    AND NOT v_old_has_image
    AND OLD.auto_activate_on_image
    AND NEW.auto_activate_on_image THEN
    NEW.is_active := true;
    NEW.auto_activate_on_image := false;
  ELSIF TG_OP = 'UPDATE' AND OLD.is_active AND NOT NEW.is_active THEN
    NEW.auto_activate_on_image := false;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS apply_content_activation ON public.occasions;
CREATE TRIGGER apply_content_activation
  BEFORE INSERT OR UPDATE ON public.occasions
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_content_activation();

ALTER TABLE public.favourites
  DROP CONSTRAINT IF EXISTS favourites_item_type_check;
ALTER TABLE public.favourites
  ADD CONSTRAINT favourites_item_type_check
  CHECK (item_type = ANY (ARRAY['listing'::text, 'event'::text, 'special'::text, 'resource'::text, 'occasion'::text]));