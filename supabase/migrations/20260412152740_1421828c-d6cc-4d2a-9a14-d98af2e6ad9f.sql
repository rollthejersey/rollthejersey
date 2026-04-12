UPDATE public.site_config
SET value = jsonb_set(value, '{subtitle}', '"​"')
WHERE key = 'hero';