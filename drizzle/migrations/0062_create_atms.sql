CREATE TABLE public.atms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank text NOT NULL,
  atm_name text NOT NULL,
  host_listing text,
  address text,
  area text,
  google_place_id text,
  google_maps_link text,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.atms TO authenticated;
GRANT ALL ON public.atms TO service_role;
ALTER TABLE public.atms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage ATMs" ON public.atms
  FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));