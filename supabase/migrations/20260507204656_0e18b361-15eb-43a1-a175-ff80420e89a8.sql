-- Drop sports updates feature
DROP TABLE IF EXISTS public.sports_api_keys CASCADE;
DROP TABLE IF EXISTS public.sports CASCADE;

-- Add sport classification to teams (for football/f1/cricket/other logos)
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS sport text NOT NULL DEFAULT 'football';
CREATE INDEX IF NOT EXISTS idx_teams_sport ON public.teams(sport);

-- Match fixtures with countdown timer
CREATE TABLE public.match_fixtures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  sport text NOT NULL DEFAULT 'football',
  league_name text,
  league_logo_url text,
  home_team_id uuid REFERENCES public.teams(id) ON DELETE SET NULL,
  away_team_id uuid REFERENCES public.teams(id) ON DELETE SET NULL,
  home_label text,
  away_label text,
  home_logo_url text,
  away_logo_url text,
  starts_at timestamptz NOT NULL,
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.match_fixtures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage fixtures" ON public.match_fixtures
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Public can read only active and not-yet-expired fixtures
CREATE POLICY "Public can view active upcoming fixtures" ON public.match_fixtures
  FOR SELECT TO anon, authenticated
  USING (is_active = true AND starts_at > now());

CREATE INDEX idx_match_fixtures_starts_at ON public.match_fixtures(starts_at);

CREATE TRIGGER trg_match_fixtures_updated
  BEFORE UPDATE ON public.match_fixtures
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-delete expired fixtures: cron job
CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE OR REPLACE FUNCTION public.delete_expired_fixtures()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.match_fixtures WHERE starts_at < (now() - interval '1 hour');
$$;

SELECT cron.schedule(
  'delete-expired-fixtures',
  '*/15 * * * *',
  $$ SELECT public.delete_expired_fixtures(); $$
);