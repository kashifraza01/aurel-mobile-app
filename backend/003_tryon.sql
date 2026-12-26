CREATE TABLE tryon_photos (
 owner_id text PRIMARY KEY REFERENCES wardrobe_profiles(user_id) ON DELETE CASCADE,
 photo text NOT NULL
);
CREATE TABLE tryon_sessions (
 id uuid PRIMARY KEY,
 owner_id text NOT NULL REFERENCES wardrobe_profiles(user_id) ON DELETE CASCADE,
 photo text NOT NULL,
 plans jsonb NOT NULL,
 results text[] NOT NULL DEFAULT '{}',
 favorites boolean[] NOT NULL DEFAULT '{true,true,true}',
 state text NOT NULL CHECK(state IN ('queued','running','failed','ready')),
 ticket uuid UNIQUE,
 updated_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tryon_history ON tryon_sessions(owner_id,created_at DESC);
CREATE UNIQUE INDEX tryon_active ON tryon_sessions(owner_id) WHERE state IN ('queued','running');
