-- Staging apply needs Colton OK. Do not apply to production without approval.
CREATE TABLE IF NOT EXISTS content_slots(
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'post',
  title TEXT NOT NULL,
  body TEXT,
  media_url TEXT,
  scheduled_for TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  approval_id TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_content_status ON content_slots(status, updated_at);
