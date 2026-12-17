GRANT SELECT ON public.atm_bank_images TO anon, authenticated;
DROP POLICY "Admins manage ATM bank images" ON public.atm_bank_images;
CREATE POLICY "Visitors read ATM bank images" ON public.atm_bank_images
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add ATM bank images" ON public.atm_bank_images
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins update ATM bank images" ON public.atm_bank_images
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete ATM bank images" ON public.atm_bank_images
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));