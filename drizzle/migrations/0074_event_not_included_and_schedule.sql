ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS not_included text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS schedule_label text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS schedule text[] NOT NULL DEFAULT '{}';