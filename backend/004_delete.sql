ALTER TABLE closet_items ADD COLUMN IF NOT EXISTS outfit_id uuid;
CREATE TABLE IF NOT EXISTS closet_pending_deletes (
  owner_id text NOT NULL,
  object_key text PRIMARY KEY
);
CREATE INDEX IF NOT EXISTS closet_pending_owner ON closet_pending_deletes(owner_id);
