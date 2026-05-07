ALTER TABLE public.match_fixtures ALTER COLUMN title DROP NOT NULL;
ALTER TABLE public.match_fixtures ALTER COLUMN starts_at DROP NOT NULL;
DROP POLICY IF EXISTS "Public can view active upcoming fixtures" ON public.match_fixtures;
CREATE POLICY "Public can view active upcoming fixtures"
ON public.match_fixtures FOR SELECT
TO anon, authenticated
USING (is_active = true AND (starts_at IS NULL OR starts_at > now()));