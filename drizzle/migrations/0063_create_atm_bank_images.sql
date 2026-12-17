CREATE TABLE public.atm_bank_images (
  bank text PRIMARY KEY,
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.atm_bank_images TO authenticated;
GRANT ALL ON public.atm_bank_images TO service_role;

ALTER TABLE public.atm_bank_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage ATM bank images"
ON public.atm_bank_images
FOR ALL
TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));