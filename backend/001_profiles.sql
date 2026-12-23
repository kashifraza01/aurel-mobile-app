CREATE TABLE public.wardrobe_profiles (
  user_id text PRIMARY KEY,
  email text NOT NULL,
  name text NOT NULL,
  preferences jsonb CHECK (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.login_grants (
  code_hash text PRIMARY KEY,
  challenge text NOT NULL,
  sealed_token text NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '90 seconds'
);
