ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS exclusive_use boolean,
  ADD COLUMN IF NOT EXISTS self_catering text;

ALTER TABLE public.listings
  DROP CONSTRAINT IF EXISTS listings_self_catering_check;

ALTER TABLE public.listings
  ADD CONSTRAINT listings_self_catering_check
  CHECK (self_catering IS NULL OR self_catering IN ('TRUE', 'FALSE', 'BOTH'));

UPDATE public.listings AS l
SET exclusive_use = true
WHERE l.exclusive_use IS NULL
  AND EXISTS (
    SELECT 1
    FROM public.listing_subcategories AS ls
    JOIN public.subcategories AS s ON s.id = ls.subcategory_id
    JOIN public.categories AS c ON c.id = s.category_id
    WHERE ls.listing_id = l.id
      AND c.title = 'Accommodation'
      AND s.title = 'Exclusive Use'
  );

UPDATE public.listings AS l
SET self_catering = 'TRUE'
WHERE l.self_catering IS NULL
  AND EXISTS (
    SELECT 1
    FROM public.listing_subcategories AS ls
    JOIN public.subcategories AS s ON s.id = ls.subcategory_id
    JOIN public.categories AS c ON c.id = s.category_id
    WHERE ls.listing_id = l.id
      AND c.title = 'Accommodation'
      AND s.title = 'Self-Catering'
  );

UPDATE public.listing_categories AS lc
SET card_primary_subcategory = NULL
WHERE lc.card_primary_subcategory IN ('Exclusive Use', 'Self-Catering')
  AND EXISTS (
    SELECT 1 FROM public.categories AS c
    WHERE c.id = lc.category_id AND c.title = 'Accommodation'
  );

UPDATE public.listings AS l
SET card_primary_subcategory = NULL
WHERE l.card_primary_subcategory IN ('Exclusive Use', 'Self-Catering')
  AND EXISTS (
    SELECT 1
    FROM public.listing_categories AS lc
    JOIN public.categories AS c ON c.id = lc.category_id
    WHERE lc.listing_id = l.id AND c.title = 'Accommodation'
  );

DELETE FROM public.subcategories AS s
USING public.categories AS c
WHERE s.category_id = c.id
  AND c.title = 'Accommodation'
  AND s.title IN ('Exclusive Use', 'Self-Catering');