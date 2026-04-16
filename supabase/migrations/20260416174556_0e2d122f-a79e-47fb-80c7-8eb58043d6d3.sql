-- Drop the public SELECT policy that exposes all columns including moderation fields
DROP POLICY IF EXISTS "Anyone can view approved reviews (no user_id)" ON public.reviews;

-- Recreate the public_reviews view to ensure it excludes moderation fields
DROP VIEW IF EXISTS public.public_reviews;

CREATE VIEW public.public_reviews
WITH (security_invoker = true)
AS
SELECT
  r.id,
  r.product_id,
  r.rating,
  r.title,
  r.body,
  r.created_at,
  r.updated_at,
  COALESCE(p.full_name, 'Anonymous') AS reviewer_name
FROM public.reviews r
LEFT JOIN public.profiles p ON p.user_id = r.user_id
WHERE r.status = 'approved';

GRANT SELECT ON public.public_reviews TO anon, authenticated;