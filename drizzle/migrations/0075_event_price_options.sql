ALTER TABLE public.events
  ADD COLUMN price_options_label text[] NOT NULL DEFAULT '{}',
  ADD COLUMN price_options text[] NOT NULL DEFAULT '{}';