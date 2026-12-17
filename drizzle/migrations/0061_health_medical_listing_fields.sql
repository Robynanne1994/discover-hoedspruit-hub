ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS practitioners text,
  ADD COLUMN IF NOT EXISTS medical_aid text[],
  ADD COLUMN IF NOT EXISTS consultation_options text[],
  ADD COLUMN IF NOT EXISTS patients text[],
  ADD COLUMN IF NOT EXISTS appointment_policy text,
  ADD COLUMN IF NOT EXISTS services text[];