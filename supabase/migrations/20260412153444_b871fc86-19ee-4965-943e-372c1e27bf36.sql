-- Initialize landing_section_order if it doesn't exist or is empty
INSERT INTO public.site_config (key, value, updated_at)
VALUES (
  'landing_section_order', 
  '["hero", "marquee", "leagues", "promos", "customProductSections", "split", "customSections", "features", "newsletter", "cta"]'::jsonb, 
  now()
)
ON CONFLICT (key) DO UPDATE 
SET value = '["hero", "marquee", "leagues", "promos", "customProductSections", "split", "customSections", "features", "newsletter", "cta"]'::jsonb, 
    updated_at = now();

-- Initialize landing_custom_sections as an empty array
INSERT INTO public.site_config (key, value, updated_at)
VALUES ('landing_custom_sections', '[]'::jsonb, now())
ON CONFLICT (key) DO NOTHING;

-- Initialize landing_custom_product_sections as an empty array
INSERT INTO public.site_config (key, value, updated_at)
VALUES ('landing_custom_product_sections', '[]'::jsonb, now())
ON CONFLICT (key) DO NOTHING;

-- Update landing_toggles to include new custom sections
DO $$
DECLARE
    current_toggles jsonb;
BEGIN
    SELECT value INTO current_toggles FROM public.site_config WHERE key = 'landing_toggles';
    IF current_toggles IS NOT NULL THEN
        UPDATE public.site_config 
        SET value = current_toggles || '{"customSections": true, "customProductSections": true}'::jsonb,
            updated_at = now()
        WHERE key = 'landing_toggles';
    ELSE
        INSERT INTO public.site_config (key, value, updated_at)
        VALUES ('landing_toggles', '{"hero": true, "marquee": true, "leagues": true, "promos": true, "customProductSections": true, "split": true, "customSections": true, "features": true, "newsletter": true, "cta": true}'::jsonb, now());
    END IF;
END $$;

-- Clean up any remaining legacy product section keys from site_config
DELETE FROM public.site_config 
WHERE key IN ('offers', 'new_arrivals', 'best_sellers', 'featured', 'retro', 'exclusives', 'picks', 'landing_products');
