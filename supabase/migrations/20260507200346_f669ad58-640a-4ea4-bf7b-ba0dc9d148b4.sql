-- Public can read approved reviews
CREATE POLICY "Anyone can view approved reviews"
ON public.reviews
FOR SELECT
TO anon, authenticated
USING (status = 'approved');

-- Explicit SELECT policy on storage.objects for the public media bucket
CREATE POLICY "Public can read media bucket"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'media');