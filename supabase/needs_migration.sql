-- =============================================================
-- Smart Need-Match Engine — needs table migration
-- Run this in: Supabase Dashboard → SQL Editor
-- =============================================================

CREATE TABLE IF NOT EXISTS needs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  description    TEXT DEFAULT '',
  category       TEXT DEFAULT '',
  latitude       DOUBLE PRECISION,
  longitude      DOUBLE PRECISION,
  location_label TEXT,
  radius_km      INT DEFAULT 50,        -- maximum distance user is willing to swap within
  status         TEXT DEFAULT 'active', -- active | fulfilled | deleted
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Row-Level Security
ALTER TABLE needs ENABLE ROW LEVEL SECURITY;

-- Owners can do everything with their own needs
CREATE POLICY "owners can manage their needs"
  ON needs FOR ALL
  USING (auth.uid() = owner_id);

-- Anyone (authenticated) can view active needs
CREATE POLICY "anyone can view active needs"
  ON needs FOR SELECT
  USING (status = 'active');

-- Index for fast user lookups
CREATE INDEX IF NOT EXISTS needs_owner_idx ON needs (owner_id);
CREATE INDEX IF NOT EXISTS needs_status_idx ON needs (status);
