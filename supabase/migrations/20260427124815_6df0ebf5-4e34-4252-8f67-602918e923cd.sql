-- Reset to a clean baseline, then grant only what's needed.

-- create_order: authenticated users only (called from cart/checkout)
REVOKE ALL ON FUNCTION public.create_order(jsonb, jsonb, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb, jsonb, text) TO authenticated;

-- delete_order: authenticated only (function itself enforces admin role)
REVOKE ALL ON FUNCTION public.delete_order(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_order(uuid) TO authenticated;

-- validate_coupon: authenticated only (used at checkout)
REVOKE ALL ON FUNCTION public.validate_coupon(text, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_coupon(text, numeric) TO authenticated;

-- has_role: authenticated only (no point checking role for anon)
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;

-- get_admin_email_by_username: MUST stay callable by anon (used on the admin login screen before sign-in)
REVOKE ALL ON FUNCTION public.get_admin_email_by_username(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_email_by_username(text) TO anon, authenticated;

-- handle_new_user: trigger only, no callers
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- set_updated_at: trigger only, no callers
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;