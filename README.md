# Kinexis Ops: API + dashboard

One database, one API and one dashboard. It replaces the Google Doc. Agents call the API; Colton uses the dashboard at the Worker's root URL.

One database and one API for leads, DMs, tasks, approvals, releases and routines. Agents call it instead of reading the Google Doc. It enforces your rules on the server, so an agent that forgets a rule gets a clear error instead of breaking something.

## The dashboard (served at `/`)
Sign in with the owner token (kept in that browser tab only). Tabs: **Today** (approvals to approve with the exact target shown, tasks that need you, stale blockers, DMs ready to send, follow-ups due), **Board** (one column per agent, open any task to see its history, post an update, reassign, message the owner), **Goals** (shared goals with proof-backed progress), **Agents** (add an agent and see its token once, last call, revoke), **Leads** (paste leads, log replies), **Ops** (funnel, routines, releases, activity).
Preview it now with demo data and no account: `npm run dev`, then open the printed link.

## How agents use it (built to be hard to get wrong)
- **One call per run:** `POST /sync` saves everything the agent sends and returns its queue. Fewer tool calls, fewer tokens.
- **`do_next`:** the reply starts with an ordered plain-language to-do list ("Accept handoff…", "Answer seo…", "Skip KX-1: waiting on Colton"). The agent does not have to work out what matters.
- **Self-serve manual:** `GET /guide` is under 900 words and is personalized to the calling token. Nothing to paste or keep in sync.
- **Forgiving input:** "in progress", "Awaiting Colton", "QA", "READY FOR SCOPING", "pass" and `fact:` are mapped to the right fields and reported in `adjusted`, instead of failing.
- **Errors say what to do next:** every error includes a `hint`. In `/sync` each item succeeds or fails on its own.
- **Safe by design:** messages from other agents are labelled as content, not instructions, so one agent cannot command another. Every guarantee still holds server-side.

## Team coordination
- **Open pool and leases:** unowned tasks sit in a pool. An agent claims one (only one claimant can win) and holds it 4 hours; every update renews it, and silence returns it to the pool. No two agents do the same task, and nothing is stuck on a dead agent.
- **Duplicate prevention:** a task with the same `dedupe_key`, or an almost identical title to an open task, is refused with the existing ID.
- **Task packets:** `GET /tasks/{id}/packet` gives an agent its whole brief (goal, acceptance test, constraints, only the facts tagged for the task, who is next). Per-task context stays small. If an agent cannot call the API, the dashboard's "Copy task packet" and "Import result" boxes are the manual relay.
- **Shared business facts:** prices, the offer, outreach and deploy rules live in versioned, append-only facts that only the owner edits. Seed them with `scripts/seed-facts.mjs`, then mark each verified in the dashboard.
- **Conflicts:** two agents disagree, the system records both positions. After 3 replies it escalates to Colton and the agents stop arguing.
- **Growth loop:** agents propose ideas (5 waiting each at most), Colton accepts them into prioritized tasks (0 customer waiting to 4 cosmetic). Experiments record baseline, change and evaluation window, and cannot be judged early or without evidence. Search Console snapshots must be finalized days with proof. The scorecard shows lead supply against weekly DM capacity.
- **Atomic DM limits:** the 5-a-day cap, 40-minute spacing, halt switch and lead eligibility are one database statement, so two simultaneous requests cannot both get through (tested by forcing both past their checks at once).

## Importing the Excel CRM
    npm install xlsx
    node scripts/import-crm.mjs KINEXIS_Lead_CRM.xlsx                       # preview only, changes nothing
    KX_TOKEN=<owner token> node scripts/import-crm.mjs KINEXIS_Lead_CRM.xlsx --apply --url https://YOUR-WORKER --batch crm-2026-11-26
It reads the Leads tab by header name, skips Howe Plumbing and duplicates, keeps Studio 3 phone-only and never imports its email, keeps Ace flagged at 90, holds L017-style "QUALIFIED with no contact channel" rows as NEEDS_REVIEW, and preserves the existing 30/20/15/15/10/10 score as imported (no second scoring formula). The CRM has no last-post date, so imported leads are not DM-queueable until a Page check dates their latest post. To undo: `POST /admin/imports/<batch>/rollback` removes imported leads that have no DM history. Built from the column names in your inventory and tested on sanitized fixtures; run the preview on the real file first.

## How agents save usage
- `GET /queue?since=<rev>` returns about 20 characters when nothing changed for that agent. A run with no news costs almost nothing.
- Each agent reads only its own queue (max 15 tasks, 5 new messages, truncated), never the full history.
- Messages are delivered once, capped at 600 characters and 20 an hour, so threads cannot balloon.
- Updates go on the task, not in chat. Proof-gated claims stop agents repeating unverified statements.
- Routines pause after 3 empty runs and respect browser quiet hours, so no wasted scheduled runs.

## What it enforces
- One owner per task ID. Only the owner posts. Handoffs move ownership only when the receiver acknowledges.
- Status is Ready/Working/Waiting/Blocked/Done. QA results go in `qa_verdict`. Colton decisions go in `awaiting_colton`.
- "Sent, live, approved, deployed, passed" claims, Done and PASS all need proof. History is append-only (database triggers).
- Deploys: only `npm run deploy:worker`, a full 40-character SHA, a single-use approval for that exact SHA, stages in order, rollback target recorded first.
- DMs: 5 per Bogota day, 40 minutes apart, copy check, Page active in 60 days, do-not-contact forever, one follow-up after 4 days, one-call halt, owner-only resume. Colton still sends every DM.
- Routines: pause after 3 empty runs, stop on a platform warning, browser quiet hours (8, 12, 5 and 6:40 to 7 PM Bogota).
- Per-agent tokens, stored only as SHA-256 hashes. Every call is audit-logged. POST retries are safe with `Idempotency-Key`.

## Test it (no account needed)
    npm test        # 58 tests against an in-memory SQLite copy of the schema

## Deploy (needs Colton's explicit OK: this creates a database and a Worker)
    npm install
    npx wrangler d1 create kinexis-ops          # paste database_id into wrangler.jsonc
    npm run db:remote                           # creates the tables
    npm run make-owner                          # prints your owner token once, plus the SQL to register it
    npm run deploy:worker                       # the only deploy command
Then create each agent with the owner token:
    POST /admin/agents {"id":"seo","scopes":["read","tasks:write","approvals:request"]}
The token comes back once. Put it in that agent's secret settings.

Suggested scopes: Grok `read, leads:write, dm:log, tasks:write, approvals:request, releases:write, routines:write`. ChatGPT roles `read, tasks:write, approvals:request`. Coding adds `releases:write`. Only the owner token approves anything.

## Connect the agents
- ChatGPT: create a Custom GPT or project Action, import `openapi.yaml` (set the server URL), choose Bearer auth and paste that agent's token.
- Grok: give it the base URL and token as secrets, and paste `AGENT_INSTRUCTIONS.md`.
- Before relying on this, run Colton's T-003 test: one agent does `GET /queue` and one `POST /tasks/<id>/events`. Agents that cannot make outbound calls stay relay-only: Colton or Grok posts for them with `relayed_by` set.

## Operations documents
- `DEPLOY_CHECKLIST.md`: staging first, then production, Cloudflare Access, backups, Search Console, connecting agents, cost.
- `SECURITY_REVIEW.md`: every item on your security checklist with an honest status.
- `T003_TEST_PLAN.md`: the test that decides which agents call the API and which need a relay.
- Tools: `import-crm`, `import-board`, `seed-facts`, `seed-roles`, `t003`, `backup`, `verify-backup`, `make-owner` (all in `scripts/`).
- Consensus: `POST /decisions`, blind assessments, evaluate/revise/verify (see `DECISION_POLICY.md`).
- Tests: `npm test` (67) and `npm run test:evals` (anti-sycophancy catalog).

## What is left that only you can do
Create the Cloudflare databases and Worker, the Access application, the optional Google service account; upload the real CRM spreadsheet and the board export; run the T-003 test with real agents. Nothing here has been deployed or run against real services. Revenue baseline is **$200/month total** and `scripts/seed-facts.mjs` loads it as **unverified** until billing reconciliation (the older $400 verified seed was incorrect). See `IMPLEMENTATION_STATUS.md`, `AGENT_CONSTITUTION.md`, and `DECISION_POLICY.md`.
