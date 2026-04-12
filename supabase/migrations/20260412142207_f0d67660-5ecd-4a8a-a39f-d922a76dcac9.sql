
-- Clear the deleted sections list
UPDATE site_config SET value = '[]'::jsonb, updated_at = now() WHERE key = 'landing_deleted';

-- Reset toggles to all enabled
UPDATE site_config SET value = '{"hero":true,"marquee":true,"leagues":true,"offers":true,"bestSeller":true,"exclusives":true,"featured":true,"retro":true,"promos":true,"split":true,"newsletter":true,"cta":true,"features":true,"newArrivals":true}'::jsonb, updated_at = now() WHERE key = 'landing_toggles';

-- Reset empty product selections
UPDATE site_config SET value = '{}'::jsonb, updated_at = now() WHERE key = 'landing_products';
