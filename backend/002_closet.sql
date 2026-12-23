CREATE TABLE closet_items (
 owner_id text NOT NULL REFERENCES wardrobe_profiles(user_id) ON DELETE CASCADE,
 import_id uuid NOT NULL,
 product_id text NOT NULL,
 name text NOT NULL,
 category text NOT NULL,
 color text NOT NULL,
 views jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(owner_id, import_id, product_id)
);
CREATE INDEX closet_owner_date ON closet_items(owner_id,created_at DESC);
CREATE TABLE closet_ai_usage (
 owner_id text PRIMARY KEY REFERENCES wardrobe_profiles(user_id) ON DELETE CASCADE,
 started_at timestamptz NOT NULL,
 attempts integer NOT NULL
);
