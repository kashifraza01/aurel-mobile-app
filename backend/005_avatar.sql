-- Private object key only. Signed URLs expire and are issued on demand.
ALTER TABLE wardrobe_profiles ADD COLUMN IF NOT EXISTS avatar_key text;
