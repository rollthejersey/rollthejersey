-- Allow targeted users to view administrative actions taken against their own account
CREATE POLICY "Users can view actions against themselves"
ON public.customer_actions
FOR SELECT
TO authenticated
USING (auth.uid() = target_user_id);