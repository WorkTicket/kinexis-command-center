-- Kinexis Ops API schema (Cloudflare D1 / SQLite). Append-only where it matters.
CREATE TABLE IF NOT EXISTS agents(id TEXT PRIMARY KEY, name TEXT NOT NULL, token_hash TEXT UNIQUE NOT NULL, scopes TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS leads(id TEXT PRIMARY KEY, name TEXT NOT NULL, name_key TEXT UNIQUE NOT NULL, city TEXT, state TEXT, page_url TEXT, last_post TEXT, detail TEXT, status TEXT NOT NULL, source TEXT, flags TEXT NOT NULL DEFAULT '{}', draft TEXT, crm_id TEXT, score INTEGER, website_status TEXT, website_url TEXT, phone TEXT, email TEXT, import_batch TEXT, created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS dm_events(id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id TEXT NOT NULL, type TEXT NOT NULL, text TEXT, note TEXT, by TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_dm_lead ON dm_events(lead_id, ts);
CREATE TABLE IF NOT EXISTS dnc(name_key TEXT PRIMARY KEY, page_url TEXT, reason TEXT, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY, title TEXT NOT NULL, owner TEXT NOT NULL, next_owner TEXT, status TEXT NOT NULL, goal_id TEXT, spec TEXT, dedupe_key TEXT, lease_until INTEGER, qa_verdict TEXT NOT NULL DEFAULT 'NOT VERIFIED', awaiting_colton INTEGER NOT NULL DEFAULT 0, priority INTEGER NOT NULL DEFAULT 3, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS task_events(id INTEGER PRIMARY KEY AUTOINCREMENT, task_id TEXT NOT NULL, agent TEXT NOT NULL, status TEXT, done TEXT, proof_label TEXT, proof TEXT, need TEXT, next TEXT, supersedes INTEGER, relayed_by TEXT, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_te_task ON task_events(task_id, ts);
CREATE TABLE IF NOT EXISTS approvals(id TEXT PRIMARY KEY, type TEXT NOT NULL, target TEXT NOT NULL, command TEXT, status TEXT NOT NULL, requested_by TEXT NOT NULL, decided_by TEXT, consumed INTEGER NOT NULL DEFAULT 0, ts INTEGER NOT NULL, decided_at INTEGER);
CREATE TABLE IF NOT EXISTS releases(sha TEXT NOT NULL, stage TEXT NOT NULL, worker_version TEXT, evidence TEXT, by TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY(sha, stage));
CREATE TABLE IF NOT EXISTS routines(id TEXT PRIMARY KEY, schedule TEXT, owner TEXT, enabled INTEGER NOT NULL DEFAULT 1, touches_browser INTEGER NOT NULL DEFAULT 0, empty_streak INTEGER NOT NULL DEFAULT 0, paused_reason TEXT);
CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY AUTOINCREMENT, routine_id TEXT NOT NULL, outcome TEXT NOT NULL, result_count INTEGER, note TEXT, by TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS idem(key TEXT PRIMARY KEY, status INTEGER, body TEXT, ts INTEGER);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, agent TEXT, method TEXT, path TEXT, status INTEGER, ts INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS task_events_no_update BEFORE UPDATE ON task_events BEGIN SELECT RAISE(ABORT,'task_events is append-only'); END;
CREATE TRIGGER IF NOT EXISTS task_events_no_delete BEFORE DELETE ON task_events BEGIN SELECT RAISE(ABORT,'task_events is append-only'); END;
CREATE TRIGGER IF NOT EXISTS dm_events_no_update BEFORE UPDATE ON dm_events BEGIN SELECT RAISE(ABORT,'dm_events is append-only'); END;
CREATE TABLE IF NOT EXISTS goals(id TEXT PRIMARY KEY, title TEXT NOT NULL, metric TEXT, target REAL, current REAL NOT NULL DEFAULT 0, due TEXT, owner TEXT, status TEXT NOT NULL DEFAULT 'active', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS goal_updates(id INTEGER PRIMARY KEY AUTOINCREMENT, goal_id TEXT NOT NULL, value REAL NOT NULL, note TEXT, proof TEXT NOT NULL, by TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT, from_agent TEXT NOT NULL, to_agent TEXT NOT NULL, task_id TEXT, kind TEXT NOT NULL DEFAULT 'info', body TEXT NOT NULL, ts INTEGER NOT NULL, read_at INTEGER);
CREATE INDEX IF NOT EXISTS ix_msg_to ON messages(to_agent, read_at);
CREATE INDEX IF NOT EXISTS ix_msg_task ON messages(task_id, id);
CREATE TRIGGER IF NOT EXISTS goal_updates_no_update BEFORE UPDATE ON goal_updates BEGIN SELECT RAISE(ABORT,'goal_updates is append-only'); END;
CREATE TABLE IF NOT EXISTS fact_versions(id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL, value TEXT NOT NULL, source TEXT NOT NULL, verified INTEGER NOT NULL DEFAULT 0, tags TEXT NOT NULL DEFAULT '', by TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_fact_key ON fact_versions(key, id);
CREATE TRIGGER IF NOT EXISTS fact_versions_no_update BEFORE UPDATE ON fact_versions BEGIN SELECT RAISE(ABORT,'fact_versions is append-only'); END;
CREATE TABLE IF NOT EXISTS conflicts(id TEXT PRIMARY KEY, task_id TEXT, topic TEXT NOT NULL, impact TEXT, status TEXT NOT NULL DEFAULT 'open', rounds INTEGER NOT NULL DEFAULT 0, decision TEXT, created_by TEXT NOT NULL, ts INTEGER NOT NULL, resolved_at INTEGER);
CREATE TABLE IF NOT EXISTS conflict_positions(id INTEGER PRIMARY KEY AUTOINCREMENT, conflict_id TEXT NOT NULL, agent TEXT NOT NULL, position TEXT NOT NULL, evidence TEXT, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS experiments(id TEXT PRIMARY KEY, hypothesis TEXT NOT NULL, target TEXT, baseline TEXT, change_made TEXT, metric TEXT NOT NULL, eval_days INTEGER NOT NULL DEFAULT 28, started_at INTEGER NOT NULL, outcome TEXT, evidence TEXT, concluded_at INTEGER, owner TEXT NOT NULL, task_id TEXT);
CREATE TABLE IF NOT EXISTS opportunities(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, why TEXT, evidence TEXT, impact INTEGER NOT NULL DEFAULT 3, proposed_by TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'proposed', task_id TEXT, ts INTEGER NOT NULL, decided_at INTEGER);
CREATE TABLE IF NOT EXISTS metrics(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, value REAL NOT NULL, unit TEXT, period_start TEXT, period_end TEXT, source TEXT, proof TEXT NOT NULL, by TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS archive(id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, line_no INTEGER, ref_id TEXT, tag TEXT NOT NULL DEFAULT '', text TEXT NOT NULL, hash TEXT UNIQUE NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_archive_ref ON archive(ref_id);
CREATE INDEX IF NOT EXISTS ix_audit_agent ON audit(agent, ts);
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'audit is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT,'audit is append-only'); END;
CREATE TRIGGER IF NOT EXISTS archive_no_update BEFORE UPDATE ON archive BEGIN SELECT RAISE(ABORT,'archive is append-only'); END;

-- Agent role profiles (logical employee ≠ model family)
CREATE TABLE IF NOT EXISTS agent_profiles(
  agent_id TEXT PRIMARY KEY,
  role_title TEXT NOT NULL,
  model_family TEXT NOT NULL DEFAULT 'unknown',
  objectives TEXT,
  kpi TEXT,
  constitution_version TEXT,
  integration_mode TEXT NOT NULL DEFAULT 'unverified',
  permitted_tools TEXT NOT NULL DEFAULT '[]',
  prohibited TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);

-- Multi-agent consensus (separate from conflict rounds)
CREATE TABLE IF NOT EXISTS decisions(
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  proposal TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'research',
  risk_level TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'collecting',
  version INTEGER NOT NULL DEFAULT 1,
  proposed_by TEXT NOT NULL,
  objective TEXT,
  alternatives TEXT,
  cost TEXT,
  expected_impact TEXT,
  evidence_summary TEXT,
  challenger_id TEXT,
  revision_round INTEGER NOT NULL DEFAULT 0,
  approval_id TEXT,
  task_id TEXT,
  blocked_reason TEXT,
  ts INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS decision_assessments(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  decision_id TEXT NOT NULL,
  decision_version INTEGER NOT NULL,
  agent TEXT NOT NULL,
  model_family TEXT NOT NULL,
  stance TEXT NOT NULL,
  rationale TEXT NOT NULL,
  evidence TEXT,
  alternatives TEXT,
  objections TEXT,
  material_objection INTEGER NOT NULL DEFAULT 0,
  confidence TEXT,
  evidence_quality REAL,
  expected_impact REAL,
  strategic_alignment REAL,
  risk_compliance REAL,
  cost_efficiency REAL,
  feasibility REAL,
  revealed INTEGER NOT NULL DEFAULT 0,
  provenance TEXT NOT NULL DEFAULT 'direct',
  relayed_by TEXT,
  ts INTEGER NOT NULL,
  UNIQUE(decision_id, decision_version, agent)
);
CREATE TABLE IF NOT EXISTS decision_evidence(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  decision_id TEXT NOT NULL,
  decision_version INTEGER NOT NULL,
  source TEXT NOT NULL,
  url TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  quality TEXT,
  by TEXT NOT NULL,
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS decision_events(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  decision_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  detail TEXT,
  by TEXT NOT NULL,
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS decision_outcomes(
  decision_id TEXT PRIMARY KEY,
  result TEXT NOT NULL,
  evidence TEXT NOT NULL,
  metric TEXT,
  by TEXT NOT NULL,
  ts INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS decision_events_no_update BEFORE UPDATE ON decision_events BEGIN SELECT RAISE(ABORT,'decision_events is append-only'); END;
CREATE TRIGGER IF NOT EXISTS decision_events_no_delete BEFORE DELETE ON decision_events BEGIN SELECT RAISE(ABORT,'decision_events is append-only'); END;
CREATE INDEX IF NOT EXISTS ix_dec_status ON decisions(status, updated_at);
CREATE INDEX IF NOT EXISTS ix_da_dec ON decision_assessments(decision_id, decision_version);

-- Content calendar (drafts / reels with owner approval status)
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
