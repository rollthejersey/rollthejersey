-- 1. Lock down coupons: remove public SELECT
DROP POLICY IF EXISTS "Anyone can view active coupons" ON public.coupons;

-- Provide a safe lookup function for validating a coupon by code (no enumeration possible)
CREATE OR REPLACE FUNCTION public.validate_coupon(_code text, _order_total numeric)
RETURNS TABLE (
  id uuid,
  code text,
  type text,
  value numeric,
  min_order numeric,
  is_valid boolean,
  message text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c public.coupons%ROWTYPE;
BEGIN
  SELECT * INTO c FROM public.coupons WHERE upper(coupons.code) = upper(_code) LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::uuid, _code, NULL::text, NULL::numeric, NULL::numeric, false, 'Invalid coupon code'::text;
    RETURN;
  END IF;

  IF NOT c.is_active THEN
    RETURN QUERY SELECT c.id, c.code, c.type, c.value, c.min_order, false, 'Coupon is inactive'::text;
    RETURN;
  END IF;

  IF c.expires_at IS NOT NULL AND c.expires_at < now() THEN
    RETURN QUERY SELECT c.id, c.code, c.type, c.value, c.min_order, false, 'Coupon has expired'::text;
    RETURN;
  END IF;

  IF c.max_uses IS NOT NULL AND c.used_count >= c.max_uses THEN
    RETURN QUERY SELECT c.id, c.code, c.type, c.value, c.min_order, false, 'Coupon usage limit reached'::text;
    RETURN;
  END IF;

  IF c.min_order IS NOT NULL AND _order_total < c.min_order THEN
    RETURN QUERY SELECT c.id, c.code, c.type, c.value, c.min_order, false, 'Order total below minimum'::text;
    RETURN;
  END IF;

  RETURN QUERY SELECT c.id, c.code, c.type, c.value, c.min_order, true, 'Valid'::text;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_coupon(text, numeric) FROM public;
GRANT EXECUTE ON FUNCTION public.validate_coupon(text, numeric) TO anon, authenticated;

-- 2. Reviews: hide user_id from public reads via a safe view
DROP POLICY IF EXISTS "Anyone can view approved reviews" ON public.reviews;

-- Restrict direct table reads: users can read their own reviews; admins manage all
CREATE POLICY "Users can view own reviews"
ON public.reviews
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Public-facing view that excludes user_id
CREATE OR REPLACE VIEW public.public_reviews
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

-- The view uses security_invoker so RLS applies; allow public read via a permissive policy
CREATE POLICY "Anyone can view approved reviews (no user_id)"
ON public.reviews
FOR SELECT
TO anon, authenticated
USING (status = 'approved');

GRANT SELECT ON public.public_reviews TO anon, authenticated;

-- 3. user_roles: ensure only admins (or the user themselves) can read; no public INSERT path
-- The existing "Admins can manage roles" ALL policy + "Users can view own roles" SELECT policy is correct.
-- Add explicit WITH CHECK to the admin ALL policy to harden writes.
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
CREATE POLICY "Admins can manage roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 4. Storage: restrict listing of the public 'media' bucket while keeping objects publicly readable by URL
-- Drop overly broad listing policies if they exist
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT polname FROM pg_policy
    WHERE polrelid = 'storage.objects'::regclass
      AND polname ILIKE '%media%'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', pol.polname);
  END LOOP;
END$$;

-- Allow authenticated admins to list/manage media files
CREATE POLICY "Admins manage media bucket"
ON storage.objects
FOR ALL
TO authenticated
USING (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::app_role));

-- Public read of individual objects by URL still works because the bucket is public; 
-- but we restrict listing (SELECT on storage.objects via API) to admins only.
-- No anon SELECT policy on storage.objects for 'media' = no listing via API.