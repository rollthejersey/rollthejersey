
-- Blog posts table
CREATE TABLE public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  content text DEFAULT '',
  excerpt text DEFAULT '',
  image_url text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published posts" ON public.blog_posts FOR SELECT TO anon, authenticated USING (is_published = true);
CREATE POLICY "Admins can manage posts" ON public.blog_posts FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Coupons table
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  type text NOT NULL DEFAULT 'percentage',
  value numeric NOT NULL DEFAULT 0,
  min_order numeric DEFAULT 0,
  max_uses integer DEFAULT null,
  used_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage coupons" ON public.coupons FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone can view active coupons" ON public.coupons FOR SELECT TO anon, authenticated USING (is_active = true);

-- Static pages table
CREATE TABLE public.static_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  content text DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.static_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published pages" ON public.static_pages FOR SELECT TO anon, authenticated USING (is_published = true);
CREATE POLICY "Admins can manage pages" ON public.static_pages FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Product filters table
CREATE TABLE public.product_filters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL DEFAULT 'select',
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.product_filters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active filters" ON public.product_filters FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "Admins can manage filters" ON public.product_filters FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Site config table (for landing page, navigation, footer)
CREATE TABLE public.site_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.site_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view config" ON public.site_config FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage config" ON public.site_config FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Seed default site config
INSERT INTO public.site_config (key, value) VALUES
('hero', '{"title": "Roll with Style", "subtitle": "Premium authentic jerseys from the world''s greatest teams", "image_url": "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1600&q=80", "button_text": "Shop Now", "button_link": "/category/football"}'::jsonb),
('split_section', '{"title": "Retro Classics", "description": "Relive legendary moments with our curated collection of vintage jerseys from the golden eras of football.", "image_url": "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=800&q=80", "button_text": "Explore Retro", "button_link": "/category/retro"}'::jsonb),
('cta_section', '{"title": "Join the Club", "description": "Create your account to track orders, save your favorites, and get early access to drops.", "button_text": "Create Account", "button_link": "/auth"}'::jsonb),
('nav_links', '[{"label": "Football", "url": "/category/football"}, {"label": "Cricket", "url": "/category/cricket"}, {"label": "Basketball", "url": "/category/basketball"}, {"label": "Retro", "url": "/category/retro"}]'::jsonb),
('footer_sections', '[{"title": "Shop", "links": [{"label": "Football", "url": "/category/football"}, {"label": "Cricket", "url": "/category/cricket"}, {"label": "Basketball", "url": "/category/basketball"}, {"label": "Retro", "url": "/category/retro"}]}, {"title": "Account", "links": [{"label": "Sign In", "url": "/auth"}, {"label": "Orders", "url": "/account/orders"}, {"label": "Wishlist", "url": "/account/wishlist"}]}, {"title": "Info", "links": [{"label": "Shipping & Returns", "url": "/pages/shipping"}, {"label": "Contact Us", "url": "/pages/contact"}, {"label": "Size Guide", "url": "/pages/size-guide"}]}]'::jsonb);

-- Seed default filters
INSERT INTO public.product_filters (name, type, options, sort_order) VALUES
('Size', 'select', '["S", "M", "L", "XL", "XXL"]'::jsonb, 1),
('Color', 'select', '["White", "Black", "Red", "Blue", "Yellow", "Green"]'::jsonb, 2),
('Material', 'select', '["Polyester", "Cotton", "Mesh"]'::jsonb, 3);

-- Seed default static pages
INSERT INTO public.static_pages (title, slug, content) VALUES
('About Us', 'about', 'Roll The Jersey is your premier destination for authentic jerseys from around the world. We bring you the best football, cricket, and basketball jerseys with guaranteed authenticity.'),
('Contact Us', 'contact', 'Email: hello@rollthejersey.com\nPhone: +880 1234 567890\nAddress: Dhaka, Bangladesh'),
('Shipping & Returns', 'shipping', 'We ship across Bangladesh within 3-5 business days. Returns accepted within 7 days of delivery for unused items in original packaging.'),
('Size Guide', 'size-guide', 'S: Chest 36", Length 27"\nM: Chest 38", Length 28"\nL: Chest 40", Length 29"\nXL: Chest 42", Length 30"\nXXL: Chest 44", Length 31"');
