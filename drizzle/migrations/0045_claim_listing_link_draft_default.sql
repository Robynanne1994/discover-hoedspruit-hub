ALTER TABLE public.claim_requests
  ADD CONSTRAINT claim_requests_listing_id_fkey
  FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;

ALTER TABLE public.claim_requests
  ALTER COLUMN status SET DEFAULT 'draft';

NOTIFY pgrst, 'reload schema';