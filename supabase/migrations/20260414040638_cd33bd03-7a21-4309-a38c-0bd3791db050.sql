
CREATE TABLE public.telegram_chat_ids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id text NOT NULL,
  label text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.telegram_chat_ids ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage telegram chat ids"
ON public.telegram_chat_ids
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view active chat ids"
ON public.telegram_chat_ids
FOR SELECT
TO anon, authenticated
USING (is_active = true);
