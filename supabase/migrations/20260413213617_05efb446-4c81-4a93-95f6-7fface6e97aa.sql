
-- Teams table
CREATE TABLE public.teams (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  logo_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view teams" ON public.teams FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage teams" ON public.teams FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- League-team assignments (many-to-many)
CREATE TABLE public.league_team_assignments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  league_id uuid NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  UNIQUE(league_id, team_id)
);
ALTER TABLE public.league_team_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view assignments" ON public.league_team_assignments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage assignments" ON public.league_team_assignments FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Add team_id to products
ALTER TABLE public.products ADD COLUMN team_id uuid REFERENCES public.teams(id) ON DELETE SET NULL;

-- Add image_url to product_variants
ALTER TABLE public.product_variants ADD COLUMN image_url text;

-- Countries table
CREATE TABLE public.countries (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  flag_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.countries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view countries" ON public.countries FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage countries" ON public.countries FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Product-country assignments (many-to-many)
CREATE TABLE public.product_countries (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  country_id uuid NOT NULL REFERENCES public.countries(id) ON DELETE CASCADE,
  UNIQUE(product_id, country_id)
);
ALTER TABLE public.product_countries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view product countries" ON public.product_countries FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage product countries" ON public.product_countries FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
