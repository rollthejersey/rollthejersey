ALTER TABLE public.match_fixtures
  ADD COLUMN IF NOT EXISTS stadium text,
  ADD COLUMN IF NOT EXISTS group_name text;