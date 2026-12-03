DROP POLICY IF EXISTS "Anyone can view config" ON public.site_config;
CREATE POLICY "Public can view storefront configuration"
ON public.site_config
FOR SELECT
TO anon, authenticated
USING (
  left(key, 4) = 'seo_'
  OR key = ANY (ARRAY[
    'contact_page',
    'cta_section',
    'footer_developer_credit',
    'footer_payments',
    'footer_sections',
    'hero',
    'landing_custom_product_sections',
    'landing_custom_sections',
    'landing_deleted',
    'landing_hero_boxes',
    'landing_leagues',
    'landing_products',
    'landing_promos',
    'landing_section_order',
    'landing_toggles',
    'brand_logos',
    'leagues_autoscroll',
    'logo',
    'match_timer_heading',
    'nav_builtin',
    'nav_buttons',
    'nav_header',
    'nav_links',
    'split_section'
  ]::text[])
);

DROP POLICY IF EXISTS "Image optimization settings are viewable by everyone" ON public.image_optimization;
CREATE POLICY "Public can view singleton image settings"
ON public.image_optimization
FOR SELECT
TO anon, authenticated
USING (singleton IS TRUE);

CREATE POLICY "Admins can view all image optimization settings"
ON public.image_optimization
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE UNIQUE INDEX IF NOT EXISTS image_optimization_singleton_true_idx
ON public.image_optimization (singleton)
WHERE singleton IS TRUE;