-- Explicit deny SELECT for non-admins on sensitive tables
CREATE POLICY "Deny non-admin select on sports_api_keys"
ON public.sports_api_keys
FOR SELECT
TO anon, authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Deny non-admin select on telegram_chat_ids"
ON public.telegram_chat_ids
FOR SELECT
TO anon, authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));