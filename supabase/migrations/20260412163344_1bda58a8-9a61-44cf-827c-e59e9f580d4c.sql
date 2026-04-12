-- Clean up old split_section (Retro Classics with empty image)
UPDATE site_config SET value = '{}'::jsonb WHERE key = 'split_section';

-- Clean up landing_deleted list (reset since we're cleaning everything)
UPDATE site_config SET value = '[]'::jsonb WHERE key = 'landing_deleted';

-- Clean up landing_toggles to only include active sections
UPDATE site_config SET value = '{"hero": true, "customProductSections": true}'::jsonb WHERE key = 'landing_toggles';

-- Clean up section order to only include relevant sections
UPDATE site_config SET value = '["hero", "customProductSections"]'::jsonb WHERE key = 'landing_section_order';

-- Remove brand_logos config (old marquee data)
DELETE FROM site_config WHERE key = 'brand_logos';