-- Update landing_toggles to remove obsolete product sections
UPDATE public.site_config
SET value = value - 'bestSeller' - 'exclusives' - 'featured' - 'newArrivals' - 'offers' - 'retro'
WHERE key = 'landing_toggles';

-- Update landing_products to remove obsolete product sections
UPDATE public.site_config
SET value = value - 'bestSeller' - 'exclusives' - 'featured' - 'newArrivals' - 'offers' - 'retro'
WHERE key = 'landing_products';

-- Update hero subtitle to zero-width space
UPDATE public.site_config
SET value = jsonb_set(value, '{subtitle}', '"​"')
WHERE key = 'hero';