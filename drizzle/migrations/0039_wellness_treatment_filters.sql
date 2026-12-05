ALTER TABLE public.listings ADD COLUMN treatment_filters text[];
COMMENT ON COLUMN public.listings.treatment_filters IS 'Wellness & Beauty treatment filter labels; CSV values are separated by pipes.';