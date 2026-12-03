DROP POLICY IF EXISTS "Admins can manage config" ON public.site_config;
DROP POLICY IF EXISTS "Public can view storefront configuration" ON public.site_config;

CREATE POLICY "Public can view storefront configuration"
ON public.site_config
FOR SELECT
TO anon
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

CREATE POLICY "Signed-in users can view storefront configuration or admins can view all"
ON public.site_config
FOR SELECT
TO authenticated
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
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Admins can insert config"
ON public.site_config
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can update config"
ON public.site_config
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can delete config"
ON public.site_config
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Public can view singleton image settings" ON public.image_optimization;
DROP POLICY IF EXISTS "Admins can view all image optimization settings" ON public.image_optimization;

CREATE POLICY "Public can view singleton image settings"
ON public.image_optimization
FOR SELECT
TO anon
USING (singleton IS TRUE);

CREATE POLICY "Signed-in users can view image settings"
ON public.image_optimization
FOR SELECT
TO authenticated
USING (
  singleton IS TRUE
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);