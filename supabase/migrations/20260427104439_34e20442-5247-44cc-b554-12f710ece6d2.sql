CREATE TABLE IF NOT EXISTS public.email_change_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  new_email text NOT NULL,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  attempts int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_change_otps_user_idx ON public.email_change_otps(user_id, created_at DESC);

ALTER TABLE public.email_change_otps ENABLE ROW LEVEL SECURITY;

-- No policies = no client access. Only service role (edge functions) can read/write.
