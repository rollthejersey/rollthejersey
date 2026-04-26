CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE public.faqs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'home',
  category_slug TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active faqs"
ON public.faqs FOR SELECT
TO anon, authenticated
USING (is_active = true);

CREATE POLICY "Admins can manage faqs"
ON public.faqs FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_faqs_scope ON public.faqs(scope, is_active, sort_order);
CREATE INDEX idx_faqs_category ON public.faqs(category_slug) WHERE category_slug IS NOT NULL;

CREATE TRIGGER update_faqs_updated_at
BEFORE UPDATE ON public.faqs
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.faqs (question, answer, scope, sort_order) VALUES
('What types of jerseys does Roll The Jersey sell?', 'We sell premium football, cricket, basketball, retro classic and away/home kit jerseys for top clubs and national teams.', 'home', 1),
('Do you deliver across Bangladesh?', 'Yes, we deliver nationwide across Bangladesh with cash on delivery and online payment options.', 'home', 2),
('How long does shipping take?', 'Orders are typically delivered within 2-5 business days depending on your location in Bangladesh.', 'home', 3),
('Are the jerseys authentic?', 'Yes, all our jerseys are premium quality replicas crafted with authentic-grade fabrics and stitching.', 'home', 4),
('Can I return or exchange a jersey?', 'Yes, we offer easy returns and size exchanges within 7 days of delivery for unworn items with original tags.', 'home', 5);