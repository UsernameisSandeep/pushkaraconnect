CREATE TABLE IF NOT EXISTS facilities (
  id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('ACCOMMODATION', 'FOOD', 'MEDICAL', 'TOILET', 'PARKING', 'TRANSPORT', 'HELP_DESK', 'OTHER')),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  contact_phone TEXT,
  verification_status TEXT NOT NULL DEFAULT 'RESEARCH_CANDIDATE'
    CHECK (verification_status IN ('RESEARCH_CANDIDATE', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED')),
  source_url TEXT,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (verification_status <> 'VERIFIED' OR source_url IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS facilities_location_category_idx
  ON facilities (location_id, category);

CREATE INDEX IF NOT EXISTS facilities_public_status_idx
  ON facilities (verification_status, category);
