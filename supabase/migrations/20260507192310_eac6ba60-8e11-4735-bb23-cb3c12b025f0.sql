
UPDATE public.sports
SET default_endpoint = 'fixtures',
    default_params = jsonb_build_object(
      'season', '2025',
      'leagues', '39,140,135,78,61,2,1,15,4'
    )
WHERE slug = 'football';

UPDATE public.sports
SET default_endpoint = 'races',
    default_params = jsonb_build_object('season', '2024')
WHERE slug = 'formula-1';
