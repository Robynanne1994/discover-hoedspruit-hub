ALTER TABLE public.events
  ADD COLUMN recurrence_exclusions date[] NOT NULL DEFAULT '{}';