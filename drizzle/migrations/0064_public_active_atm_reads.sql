GRANT SELECT ON public.atms TO anon, authenticated;

CREATE INDEX IF NOT EXISTS atms_is_active_idx
  ON public.atms (is_active);

CREATE POLICY "Visitors can read active ATMs"
  ON public.atms
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);