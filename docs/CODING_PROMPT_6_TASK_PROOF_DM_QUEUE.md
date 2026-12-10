# Coding prompt 6 — Task proof loop + DM send queue

Paste everything below the line into Colton's coding agent (Cursor). One branch, **Command Center staging only**, stop for approval.

---

## Goal

Ship ranked items **4** and **5** so the board stops lying and Colton’s DM day has a real pace:

4. **Close the loop on tasks.** Done requires attached proof (link, file URL, or commit SHA). Anything stuck at **Working for 48 hours** is flagged automatically on Home / Work.
5. **A DM queue for Colton.** One first-touch draft at a time, with a live timer that enforces the **40-minute gap**. Tap **Sent** → lead moves to CONTACTED / next in queue.

Do **not** build items 6–7 (content calendar; live GA4 / GSC daily / Stripe connectors). Do **not** touch the public website (`kinexis-digital`). Do **not** deploy production Command Center or the live site.

## Start from (live staging — FACT)

Repo: **kinexis-command-center** (local folder may be `kinexis-api`; Worker `kinexis-ops-api`).  
Remote: `https://github.com/WorkTicket/kinexis-command-center.git`.

- **Staging only:** `https://ops-staging.kinexisdigital.com` · `/app`
- Prefer branch tip of open PR #1 if still unmerged (`feat/pipeline-scorecard-approvals`), else `main` after merge. Re-fetch and report the SHA you start from.
- Staging Worker was deployed at tip including pipeline/scorecard/approvals (e.g. `33863da` era) — confirm current staging vs branch before coding.
- Read first:
  - `schema.sql` — `tasks`, `task_events`, `leads`, `dm_events`
  - `src/app.js` — `postEvent` / Done+proof rules, `CLAIM` regex, `summary().stale`, `health().stuck_tasks`, `GAP_MIN=40`, `CAP=5`, `dmToday`, `dmSent`, `caps()`
  - `src/ui.html` — Home DM cards, Work board, Outreach
  - `openapi.yaml`, `AGENT_CONSTITUTION.md`, `DECISION_POLICY.md`
  - `docs/CODING_PROMPT_5_PIPELINE_SCORECARD_APPROVALS.md` (shipped; do not re-litigate 1–3)

**What already exists (extend, do not reinvent):**

| Area | Live today |
|------|------------|
| Done + proof | API already rejects `Done` without `proof`; FACT claims need `proof_label:FACT` + proof |
| Stale flags | `/summary` `stale` = Blocked/Waiting > 1 day; `health.stuck_tasks` = Working/Waiting/Blocked > **3 days** |
| Work UI | Status + proof fields on task thread; no prominent “proof attached” badge; no 48h Working alarm |
| DM spacing | Server enforces 40 min + 5/day on `POST /leads/:id/dm/sent`; Home shows many ready drafts at once; `wait_min` disables Sent |
| DM queue UX | Not one-at-a-time; timer is a static “wait N min” string, not a countdown; Sent does not auto-advance the queue |

## Hard rules

- **Command Center staging only.** No `kinexis-digital` deploys. No production ops Worker. No `npm run deploy` or `npm run search:notify`. Staging ops deploy only with `npm run deploy:staging` **after Colton approves the exact SHA**.
- No secrets in code, logs, commits, or chat.
- No full UI redesign. Match `/app` vanilla HTML/JS.
- Agents never send DMs. Colton taps Sent; API remains the gate.
- Halt / quiet hours / Cap / 40-minute gap stay authoritative on the server — UI timer is a helper, not a bypass.
- Label FACT / INFERENCE / ASSUMPTION / UNVERIFIED. Do not invent stuck counts.
- One PR/branch. Stop when acceptance is met or blocked on Colton.

---

## Feature 4 — Task proof + 48h Working flag

### Product

1. **Done needs visible proof**
   - Work thread: when status → Done, require proof field (link, commit SHA, or file URL). Keep existing API checks; tighten UI so the Save button won’t fire Done with empty proof.
   - Show proof on the latest Done event in the thread and on the Work card (small “Proof” chip / link).
   - Optional proof_type hint: `link` | `commit` | `file` (store in event `done`/`proof` text or flags — no new table required unless cleaner; prefer no schema change).

2. **48-hour Working flag**
   - Treat a task as **overdue Working** when `status === 'Working'` and `updated_at` older than **48 hours** (use existing ms clocks; document timezone = same as server `now`).
   - Surface in:
     - `GET /summary` → e.g. `stale_working: [...]` (separate from today’s Blocked/Waiting `stale`)
     - `GET /health` → include Working>48h in stuck or a dedicated list (do not remove the 3-day stuck list; add or narrow clearly)
     - Home: section **“Working > 48 hours”** with owner + age + open task
     - Work board: warn styling on those cards
   - Do **not** auto-move status. Flag only. Owner/agent must update.

3. **Proof on Done from agents**
   - Keep server rejection of Done without proof. Improve error `hint` to say: attach link, commit SHA, or file URL.
   - Relay / workpack path must still fail closed without proof.

### Acceptance

- [ ] Cannot mark Done from UI without proof text.
- [ ] API still rejects Done without proof (existing + any new UI path).
- [ ] Tasks Working with no update for ≥48h appear on Home and in summary/health.
- [ ] Blocked/Waiting >1 day behavior remains (or is documented if you unify labels).
- [ ] Tests cover: Done without proof → 422; Working aged 48h+ appears in the new list; Working aged 47h does not.

---

## Feature 5 — DM queue (one at a time + 40-minute timer)

### Product

Dedicated **DM Queue** experience (Home strip and/or Outreach sub-view — prefer promoting Home “Messages to send today” into a focused queue, keep Outreach for lists):

1. **One card at a time** from `GET /dm/today` `ready[]` (stable order: existing `created_at` / current API order — document it).
2. **Live countdown** until next send is allowed, driven by `caps.wait_min` / last sent timestamp (poll or tick every 1s in UI; re-fetch caps on Sent).
3. Actions: **Copy text**, **Sent** (calls existing `POST /leads/:id/dm/sent`), disabled while halted, cap exhausted, or timer > 0.
4. On successful Sent: toast, advance to next ready lead (or empty state). Lead status becomes CONTACTED via existing API.
5. Show queue position: “2 of 7 ready · N left today · gap 40 min”.
6. Drafts that fail lint stay in `needs_draft` (existing) — not in the send queue until lint OK.

### API (minimal)

- Prefer existing `/dm/today` + `/leads/:id/dm/sent`. If helpful, add `GET /dm/queue` that returns `{current, remaining, caps, next_eligible_at}` without changing send rules.
- Do not weaken CAP=5 or GAP_MIN=40.

### Acceptance

- [ ] Only one ready DM shown as the active send card.
- [ ] Timer counts down; Sent stays disabled until gap clears (and server still enforces).
- [ ] Sent advances queue and logs CONTACTED.
- [ ] Halt / cap still block.
- [ ] Tests: spacing rejection still 429; queue helper (if added) matches caps.

---

## Out of scope

- Content calendar (item 6)
- GA4 / Meta / Stripe auto-connectors (item 7)
- Website form → CRM (CODING_PROMPT_4)
- Production Command Center or live site deploy
- Changing INTERESTED chip / pipeline / scorecard / approvals from prompt 5 except where needed to link navigation

## Verification and stop

1. Branch e.g. `feat/task-proof-dm-queue` from current staging tip / PR #1 base as appropriate.
2. Update `src/app.js`, `src/ui.html` (+ `npm run build:ui`), `openapi.yaml` if new routes, `test/run.mjs` and/or `test/workflows.mjs`.
3. `npm run test:all`.
4. Open PR. **STOP.** Ask Colton for exact-SHA **staging** deploy: `npm run deploy:staging` only. No live site. No prod ops.

## Open questions for Colton (do not guess)

1. Should Working>48h also auto-set `awaiting_colton=1`, or flag-only?
2. Is proof “file” allowed as a Drive/Dropbox URL only, or do you want Worker uploads later (default: URL only)?
3. DM queue order: oldest ready first (current) vs highest score / city priority?
