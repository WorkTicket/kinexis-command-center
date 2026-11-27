# Current task

## Goal
Secure integration + employee activation (features frozen).

## Status
Security verified on staging. CRM 37 leads reconciled. Board partial archive only. API-side T-003 PASS for priority five; live platform T-003 still required.

## Done this pass
- Disabled workers.dev bypass; Access-only host
- Fixed `/sync` D1 “too many compound SELECT terms” bug
- Security verification doc
- Lead/outreach/DNC reconciliation
- Archived 20 pre-reset board lines (no activate)
- `scripts/t003-staging.mjs` green for grok/seo/sales/qa/claude scopes + sync

## Next (exact)
1. Owner: paste Group-1 install packets (Grok, Cursor, QA, Compliance) using `.local` tokens + Access headers; run real T-003 per `T003_TEST_PLAN.md`
2. Export full Google Doc board history → re-run `import-board.mjs` archive → selective activate only after review
3. Priority T-003: SEO, Sales, Claude (after Group 1)
4. First real cross-family consensus decision (no simulation)
5. Live anti-sycophancy evals only after connectivity evidence
6. Production remains blocked

## Blockers needing owner
- Real ChatGPT/Grok/Claude scheduled Actions with Access headers (or accept manual relay)
- Full Agent Board Google Doc export
