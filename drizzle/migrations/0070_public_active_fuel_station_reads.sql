GRANT SELECT ON public.fuel_stations TO anon;

CREATE POLICY "Visitors can read active fuel stations"
  ON public.fuel_stations FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE INDEX IF NOT EXISTS fuel_stations_is_active_idx
  ON public.fuel_stations (is_active);

REVOKE INSERT, UPDATE, DELETE ON public.fuel_stations FROM anon;