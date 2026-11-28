# Failure log

Append-only. Newest first.

## 2026-11-28 — Remote `main` missing local ChatGPT integration pack
- **Symptom:** Browser/GitHub view of `main` had no `chatgpt/ROSTER.md` or SEO addendum; agent could not follow required `/docs` process files.
- **Cause:** Local uncommitted work (connectivity + Project addenda) not pushed; five process docs never existed.
- **Fix:** Add CODING-PLAYBOOK / REPO-MAP / FAILURE-LOG / LESSONS-LOG / ESTIMATE-LOG; commit and push ChatGPT pack + mode docs.
- **Status:** In progress this session.

## 2026-11-28 — MCP Worker self-fetch 522
- **Symptom:** MCP `ops_me` / `ops_sync` returned Cloudflare 522 on staging.
- **Cause:** Worker HTTP-calling its own public hostname.
- **Fix:** In-process `dispatch` from MCP → `handle()`.
- **Status:** Fixed; Grok interactive T-003 passed.

## 2026-11-28 — T-003 createTask 409 similar titles
- **Symptom:** Preparing claude/qa/sales/cursor tasks failed as “Duplicate task: similar to …”.
- **Cause:** Title Jaccard dedupe ≥0.7 across synthetic probes.
- **Fix:** Unique per-employee titles including id + random suffix + timestamp.
- **Status:** Fixed in `prepare-employee-t003.mjs`.
