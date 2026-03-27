
CREATE TABLE public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage notices" ON public.notices
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view active notices" ON public.notices
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

INSERT INTO public.notices (text, is_active, sort_order)
VALUES ('FREE SHIPPING ON ORDERS OVER ৳5,000 — BANGLADESH ONLY', true, 0);
