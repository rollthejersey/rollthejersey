-- Inbox emails table for customer conversations
CREATE TABLE public.emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  direction text NOT NULL CHECK (direction IN ('inbound','outbound')),
  thread_id uuid NOT NULL DEFAULT gen_random_uuid(),
  from_email text NOT NULL,
  from_name text,
  to_email text NOT NULL,
  subject text,
  text_body text,
  html_body text,
  status text NOT NULL DEFAULT 'unread' CHECK (status IN ('unread','read','replied','archived')),
  message_id text,
  in_reply_to text,
  raw jsonb,
  replied_by uuid,
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_emails_thread ON public.emails(thread_id, created_at);
CREATE INDEX idx_emails_status ON public.emails(status);
CREATE INDEX idx_emails_created ON public.emails(created_at DESC);
CREATE INDEX idx_emails_from ON public.emails(from_email);

ALTER TABLE public.emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage emails"
ON public.emails FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_emails_updated_at
BEFORE UPDATE ON public.emails
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();