# Security review (honest status)

"Tested" means an automated test in `test/run.mjs` (58 tests) or a script run on my side. Nothing has been tested on real Cloudflare, Google, or ChatGPT yet.

| # | Requirement | Status | Evidence / what you must do |
|---|---|---|---|
| 1 | Separate staging and production | Built | Separate Worker and separate database in `wrangler.jsonc`. You create them (DEPLOY_CHECKLIST steps 4, 17). |
| 2 | Dashboard login and admin MFA | Built, tested with synthetic logins | Owner tokens are refused without a valid Cloudflare Access login (forged, expired, wrong-app, unknown-key all fail). You create the Access app and require MFA in its policy (steps 12 to 16). |
| 3 | Individual, revocable agent credentials | Built, tested | Own token per agent, stored only as a SHA-256 hash, revoked instantly. |
| 4 | Least-privilege permissions | Built, tested | Scoped tokens. Agents cannot approve, create agents, resume halts, edit facts or read the audit log. |
| 5 | Encrypted integration credentials | Built | Google key goes in Worker secrets, never in code or git. Agent tokens hashed. Owner token shown once. |
| 6 | No secrets in prompts, tasks or messages | Built, tested | Requests containing tokens, private keys or API-key patterns are rejected. The export contains no token hashes. This cannot stop a human pasting a secret into chat. |
| 7 | Atomic outreach restrictions | Built, tested | Cap, spacing, halt and eligibility are one database statement. Test forces two requests past every check at the same instant, and fails against the old design. |
| 8 | Single-use, exact-SHA deploy approvals | Built, tested | Full 40-character SHA, `npm run deploy:worker` only, one use, stage order enforced, rollback target required first. |
| 9 | Append-only audit history | Built, tested | Database triggers block edits and deletes on task events, DM events, facts, goals, audit and archive. Audit is readable by the owner only. |
| 10 | Backups and tested restoration | Built, restore tested locally | `npm run backup` exports and immediately restores into an empty database and checks integrity, counts and triggers. Not yet run against real D1: do `npm run backup:staging` (step 10). |
| 11 | Client-level data isolation | Not applicable yet | No client data is stored. Client workspaces were deliberately not built. Revisit before adding them. |
| 12 | Protection against malicious instructions in content | Partly | Messages and imported history are labelled as data, not instructions, and the guide tells agents the same. A language model can still be fooled, so the hard rules are also enforced in code. |
| 13 | Emergency stop | Built, tested | One click halts all DMs and browser routines. Only the owner resumes. Routines pause themselves after 3 empty runs or a platform warning. |
| 14 | Data export, retention, deletion | Built, tested | Owner export of everything (`GET /admin/export`). Lead deletion keeps the do-not-contact list on purpose. Suggested retention: keep audit and DM history while the business operates; revisit yearly. |
| + | Rate limits | Built, tested | 240 calls a minute per agent, then 429 with advice to batch. Also 20 messages an hour. |
| + | Idempotency | Built, tested | Retried POSTs with the same key do not duplicate. |
| + | Never sends, posts, deploys or spends | Built | There is no code path that does. Colton sends every DM. |

## Not verified (be skeptical here)
- That Cloudflare Access's login cookie is accepted by the Worker in real use (tested only with synthetic signed logins).
- D1's behavior under real concurrent load (the atomic statement is correct by construction and tested with an in-memory database).
- The Search Console sync against the real Google API.
- Whether your scheduled ChatGPT tasks can call the API (T-003).
- The CRM importer on your real spreadsheet.
