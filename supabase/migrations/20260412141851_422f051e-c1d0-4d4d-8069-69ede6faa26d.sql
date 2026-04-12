
-- Create brands table
CREATE TABLE public.brands (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  logo_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;

-- Admins can manage brands
CREATE POLICY "Admins can manage brands"
  ON public.brands FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Anyone can view brands
CREATE POLICY "Anyone can view brands"
  ON public.brands FOR SELECT
  TO anon, authenticated
  USING (true);
