CREATE POLICY "Registered sessions only for profile reads" ON public.profiles
  AS RESTRICTIVE
  FOR SELECT
  TO authenticated
  USING (
    COALESCE((SELECT auth.jwt() ->> 'is_anonymous'), 'false') <> 'true'
  );