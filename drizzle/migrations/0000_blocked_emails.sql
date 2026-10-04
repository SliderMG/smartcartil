CREATE TABLE public.blocked_emails (
  email text PRIMARY KEY,
  blocked_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.blocked_emails TO service_role;
ALTER TABLE public.blocked_emails ENABLE ROW LEVEL SECURITY;