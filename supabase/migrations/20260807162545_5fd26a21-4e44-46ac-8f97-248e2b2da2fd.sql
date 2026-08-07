CREATE TABLE public.image_optimization (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  lazy_loading_enabled boolean NOT NULL DEFAULT true,
  effect text NOT NULL DEFAULT 'fade',
  duration_ms integer NOT NULL DEFAULT 500,
  easing text NOT NULL DEFAULT 'cubic-bezier(0.22, 1, 0.36, 1)',
  placeholder_color text NOT NULL DEFAULT '#f5f5f5',
  blur_amount integer NOT NULL DEFAULT 12,
  compression_quality integer NOT NULL DEFAULT 82,
  max_dimension integer NOT NULL DEFAULT 1600,
  target_kb integer NOT NULL DEFAULT 500,
  auto_compress_uploads boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.image_optimization TO anon;
GRANT SELECT, INSERT, UPDATE ON public.image_optimization TO authenticated;
GRANT ALL ON public.image_optimization TO service_role;

ALTER TABLE public.image_optimization ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Image optimization settings are viewable by everyone"
  ON public.image_optimization FOR SELECT USING (true);

CREATE POLICY "Admins can insert image optimization settings"
  ON public.image_optimization FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update image optimization settings"
  ON public.image_optimization FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_image_optimization_updated
  BEFORE UPDATE ON public.image_optimization
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.image_optimization (singleton) VALUES (true);