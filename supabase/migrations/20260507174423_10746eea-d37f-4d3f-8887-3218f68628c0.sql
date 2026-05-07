
CREATE TABLE public.sports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  label text NOT NULL,
  api_provider text NOT NULL,
  api_host text NOT NULL,
  default_endpoint text NOT NULL DEFAULT '',
  default_params jsonb NOT NULL DEFAULT '{}'::jsonb,
  icon text,
  enabled boolean NOT NULL DEFAULT true,
  widget_enabled boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view enabled sports" ON public.sports
  FOR SELECT TO anon, authenticated USING (enabled = true);

CREATE POLICY "Admins can view all sports" ON public.sports
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage sports" ON public.sports
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER sports_set_updated_at
  BEFORE UPDATE ON public.sports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.sports_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL UNIQUE,
  api_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sports_api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage api keys" ON public.sports_api_keys
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER sports_api_keys_set_updated_at
  BEFORE UPDATE ON public.sports_api_keys
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.sports (slug, name, label, api_provider, api_host, default_endpoint, default_params, icon, enabled, widget_enabled, sort_order) VALUES
  ('football','Football','FOOTBALL','api-football','v3.football.api-sports.io','fixtures','{"live":"all"}'::jsonb,'⚽',true,true,1),
  ('formula-1','Formula 1','FORMULA 1','api-formula-1','v1.formula-1.api-sports.io','races','{"season":"2026","next":"5"}'::jsonb,'🏎️',true,false,2),
  ('cricket','Cricket','CRICKET','api-cricket','v1.cricket.api-sports.io','matches','{"live":"all"}'::jsonb,'🏏',false,false,3);

INSERT INTO public.sports_api_keys (provider, api_key) VALUES
  ('api-football','a6b5b0c44f4bfe97a4bb4fb5c66796f7'),
  ('api-formula-1','a6b5b0c44f4bfe97a4bb4fb5c66796f7');
