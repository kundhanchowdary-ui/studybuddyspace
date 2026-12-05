-- Harden peer/student data visibility: require authenticated session for student profiles,
-- subjects, struggles, and badges instead of anonymous public read access.

DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Authenticated users view student profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Struggles viewable by everyone" ON public.struggles;
CREATE POLICY "Authenticated users view struggles"
  ON public.struggles FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Badges viewable by everyone" ON public.user_badges;
CREATE POLICY "Authenticated users view badges"
  ON public.user_badges FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "User subjects viewable by everyone" ON public.user_subjects;
CREATE POLICY "Authenticated users view subjects"
  ON public.user_subjects FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Revoke direct anonymous execute on internal helper functions if any, keep authenticated access clean
REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
