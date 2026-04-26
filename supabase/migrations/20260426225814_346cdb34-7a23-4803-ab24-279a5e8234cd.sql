-- ───────────────────────────────────────────────
-- 1. admin_settings table (single-row settings)
-- ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.admin_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  email text NOT NULL,
  -- enforces a single row
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

-- Public can read (needed for login page to resolve username → email)
CREATE POLICY "Anyone can view admin settings"
ON public.admin_settings
FOR SELECT
TO anon, authenticated
USING (true);

-- Only admins can insert/update/delete
CREATE POLICY "Admins can manage admin settings"
ON public.admin_settings
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- updated_at trigger
CREATE TRIGGER admin_settings_set_updated_at
BEFORE UPDATE ON public.admin_settings
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Seed the default username (email is empty until admin sets it from the dashboard)
INSERT INTO public.admin_settings (username, email)
VALUES ('rtj-aabir-vai', '')
ON CONFLICT DO NOTHING;

-- ───────────────────────────────────────────────
-- 2. Resolve username → email for the login page.
--    SECURITY DEFINER so it can be called by anon
--    without exposing the full table row.
-- ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_admin_email_by_username(_username text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email
  FROM public.admin_settings
  WHERE lower(username) = lower(_username)
  LIMIT 1
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_email_by_username(text) TO anon, authenticated;

-- ───────────────────────────────────────────────
-- 3. delete_order: admin-only hard delete that
--    cascades to order_items / order_notes /
--    order_cancellations.
-- ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.delete_order(_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only admins can delete orders';
  END IF;

  DELETE FROM public.order_notes         WHERE order_id = _order_id;
  DELETE FROM public.order_cancellations WHERE order_id = _order_id;
  DELETE FROM public.order_items         WHERE order_id = _order_id;
  DELETE FROM public.orders              WHERE id       = _order_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_order(uuid) TO authenticated;