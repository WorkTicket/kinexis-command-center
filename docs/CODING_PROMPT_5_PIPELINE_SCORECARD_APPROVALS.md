# Coding prompt 5 — Lead pipeline + daily scorecard + approval inbox

Paste everything below the line into Colton's coding agent (Cursor). One branch, staging only, stop for approval.

---

## Goal

Ship the three Command Center features that unblock $50K execution:

1. **Lead pipeline** — one list for every lead (forms, Facebook DMs, daily searches) with status + source, so the funnel is visible.
2. **Daily scorecard** — day-by-day numbers (GSC clicks, GA4 form leads, Facebook reach/followers, MRR, calls booked) so people are judged on real metrics, not manual pulls.
3. **Approval inbox** — one screen to Approve / Decline anything that needs Colton (deploy with exact SHA, ad changes, outreach drafts, pricing decisions like the pilot).

Do **not** build items 4–7 from the ranked list in this branch (task proof/48h flags, DM queue timer, content calendar, live GA4/GSC/Stripe connectors beyond what already exists). Leave stubs/hooks only where needed for later.

## Start from (live staging — FACT)

You are in the **kinexis-command-center** repo (local folder may be `kinexis-api`; package/Worker name `kinexis-ops-api`). Remote: `https://github.com/WorkTicket/kinexis-command-center.git`.

- **Staging only:** `https://ops-staging.kinexisdigital.com` · dashboard `/app`
- Confirm current `main` SHA before branching (as of prompt authoring: `978a359` — re-fetch and report the live SHA you started from).
- Read first:
  - `schema.sql` — `leads`, `dm_events`, `metrics`, `approvals`, `fact_versions`, `tasks`, `decisions`
  - `src/app.js` — `LEAD_STATUS`, `scorecard()`, `reqApproval` / `decide` / `listAppr`, `/summary` `needs_colton`
  - `src/ui.html` + `src/ui.js` — owner Command Center UI
  - `openapi.yaml` — approval type enum, `/scorecard`, `/metrics`, `/leads`
  - `docs/REVENUE_PLAN_2027.md` §11.7 (Friday scorecard fields) and §11.2 (qualification / booked / held)
  - `docs/CODING_PROMPT_4_MEASUREMENT_CRM.md` (website CRM + Dec 11 measurement — **sibling work**; do not re-implement website tracking here)
  - `AGENT_CONSTITUTION.md` + `DECISION_POLICY.md`

**What already exists (extend, do not reinvent):**

| Area | Live today |
|------|------------|
| Leads | D1 `leads` with `status`, `source`, CRM import; statuses: `NEW`, `NEEDS_REVIEW`, `QUALIFIED`, `DM_ELIGIBLE`, `CONTACTED`, `REPLIED`, `INTERESTED`, `WON`, `LOST`, `DO_NOT_CONTACT` |
| Funnel UI | Outreach / DM-centric, not a sales pipeline board |
| Scorecard | `GET /scorecard` — DM funnel counts, leads_by_status, open tasks, pending approvals, MRR fact, latest metrics |
| Metrics | `metrics` table + GSC cron (`src/gsc.js`) writing `gsc_clicks_28d` etc.; **no daily scorecard row UI** |
| MRR | `fact_versions` key `mrr` — conflict $200 vs $400 is **UNVERIFIED**; do not invent the truth |
| Approvals | `approvals` types: `deploy \| send \| money \| database \| account \| publish \| other`; Home shows pending approve/deny; deploy requires full 40-char SHA + `npm run deploy:worker` |
| Decisions | Multi-agent `decisions` (pricing/deploy/etc.) can escalate to owner approval — keep that path; surface those in the inbox |

**Scattered lead sources to absorb (read-only migrate / import path, do not delete originals):**

- `migration/command_center_migration_2026-11-27/01_crm/` (xlsx/csv)
- `migration/.../02_lead_batches/*.md` and call sheets
- Website forms live in sibling `kinexis-digital` (`/api/contact`) — this branch may add a **Command Center ingest endpoint** for future wiring, but do **not** change the public website unless Colton explicitly expands scope.

## Hard rules

- **Staging only.** No production deploy. No `npm run deploy` or `npm run search:notify`. Deploy to staging only with `npm run deploy:worker` **after Colton approves the exact SHA**.
- Schema / migration SQL: prepare in the PR; **do not apply to prod**. Applying to staging D1 needs Colton's explicit OK in chat.
- No secrets in code, logs, commits, or chat. Never print tokens, Access JWTs, GSC SA keys, or owner Bearer tokens.
- No redesign of the whole Command Center. Match existing `/app` visual language (vanilla `ui.html` / `ui.js`). Add tabs/sections; do not rebuild React.
- Label every number and seed FACT / INFERENCE / ASSUMPTION / UNVERIFIED. Never invent clicks, leads, MRR, or Facebook counts.
- Agents still cannot autonomous DM / deploy / spend. Approvals remain single-use and consume against exact `target`.
- Outbound cold outreach remains gated on existing decisions (e.g. D-kkhp3bd4). Pipeline statuses must not bypass halt / quiet hours / Colton-only DM rules.
- One PR/branch. Stop when acceptance below is met or blocked on Colton.

---

## Feature 1 — Lead pipeline

### Product

One **Pipeline** view (new tab or first-class section under Leads) showing every lead as a row (and optionally simple columns/Kanban) with:

- **Status (sales funnel):** map UI labels → storage:
  - `new` → `NEW` (and treat `NEEDS_REVIEW` as new-queue unless Colton prefers a separate column)
  - `contacted` → `CONTACTED`
  - `replied` → `REPLIED` (keep `INTERESTED` as a sub-state or filter chip, still visible)
  - `call booked` → **`CALL_BOOKED`** (new status — add to `LEAD_STATUS` in `src/app.js`, OpenAPI, UI filters)
  - `won` → `WON`
  - `lost` → `LOST`
- Keep outreach-only statuses (`DM_ELIGIBLE`, `QUALIFIED`, `DO_NOT_CONTACT`) as filters / secondary badges so existing DM workflow does not break.
- **Source** (required on create/update when missing): e.g. `form`, `facebook_dm`, `daily_search`, `referral`, `partner`, `import`, `other` — free text OK if enum + “other”; store in `leads.source`.
- Click a lead → detail: contact fields, status history via `dm_events` / new `lead_events` if needed, draft, CRM id, links.
- Actions: change status, set source, add note (append-only event), mark call booked (sets `CALL_BOOKED` + timestamp note).

### API

- Extend `PUT` or add `PATCH /leads/:id` (or reuse existing update path if present) for `status` + `source` with validation against `LEAD_STATUS`.
- `GET /leads` already lists — add query params: `status`, `source`, `q` (name search), pagination if missing.
- `GET /pipeline` or enrich `GET /scorecard` / `GET /summary` with funnel counts for the **six sales statuses** above (counts only; no fake conversion rates until volume rules in existing scorecard note still apply).
- Optional: `POST /leads/ingest` for form posts (idempotent on dedupe key / email+day) — stub authenticated; document contract for website wiring later. Do not require website change in this PR.

### Acceptance

- [ ] Staging UI shows one Pipeline list with status + source for imported/existing leads.
- [ ] Status can move through new → contacted → replied → call booked → won/lost without leaving the UI.
- [ ] `CALL_BOOKED` is a first-class status in API + DB validation.
- [ ] Existing Outreach / DM queue still works for `DM_ELIGIBLE` leads.
- [ ] Funnel counts for the six statuses visible on Pipeline or scorecard.

---

## Feature 2 — Daily scorecard

### Product

A **Scorecard** view (Home strip + dedicated section) that stores **one row per calendar day** (America/Bogota or document the timezone you use — match existing quiet-hours convention) with:

| Field | Metric name / source | Notes |
|-------|----------------------|--------|
| GSC clicks | Prefer daily `gsc_clicks` if present; else show latest `gsc_clicks_28d` as **context only**, labeled rolling-28d | Manual `POST /metrics` OK if cron has no daily series yet |
| GA4 form leads | `ga4_form_leads` | Manual entry until connector (item 7); never invent |
| Facebook reach | `fb_reach` | Manual / UNVERIFIED until Meta |
| Facebook followers | `fb_followers` | Manual / UNVERIFIED until Meta |
| MRR | from `fact_versions` `mrr` **and/or** daily `mrr` metric | Show verified flag; surface $200 vs $400 conflict as UNVERIFIED banner, do not pick a winner |
| Calls booked | count of leads with status `CALL_BOOKED` that day **or** metric `calls_booked` | Prefer CRM-derived count when status exists |

UI: last 14–30 days table; today editable for manual fields; blank cells = “not measured”, never estimated.

### API / data

- Prefer reusing `metrics` with `period_start` = `period_end` = `YYYY-MM-DD` and stable `name`s listed above. If a dedicated `daily_scorecard` table is cleaner, prepare migration SQL (Colton must approve apply).
- Extend `GET /scorecard` to include `daily: [...]` for the last N days (join/rollup from metrics + CRM counts + latest MRR fact).
- Keep existing DM funnel block; do not delete it — rename/label as “Outreach funnel” vs “Daily scorecard”.
- Friday export (markdown or CSV) matching plan §11.7 fields that we have; blank + “not measured” for the rest. Owner-protected route or script under `scripts/`.

### Acceptance

- [ ] Day-by-day scorecard visible in `/app` for at least GSC (existing or manual), MRR fact, calls booked (from pipeline), and placeholders for GA4/FB.
- [ ] Manual metric entry for GA4/FB/MRR does not require code deploy (API + UI).
- [ ] No invented numbers; missing = blank / “not measured”.
- [ ] MRR conflict called out as UNVERIFIED until Colton reconciles.

---

## Feature 3 — Approval inbox

### Product

Dedicated **Approvals** inbox (promote Home pending list into a full screen):

- One card per `approvals.status = 'pending'`, plus decisions in `needs_owner_approval` / escalated that lack a decided approval.
- Each card shows: type, who requested, when, **exact target** (full SHA for deploy, draft text for outreach, dollar/price for money/pricing, ad summary for ads), optional command.
- Big **Approve** / **Decline** actions (existing `POST /approvals/:id/decide`).
- After decide, card leaves the inbox; history remains under existing approvals list.

### Types (extend enum carefully)

Keep: `deploy`, `send`, `money`, `database`, `account`, `publish`, `other`.

Add (OpenAPI + `reqApproval` validation + UI labels):

- `ad` — ad copy/budget/creative change; `target` = exact change summary
- `outreach_draft` — first-touch or follow-up draft; `target` = exact message text (or lead id + draft hash); approving does **not** send — Colton/send path still required
- `pricing` — e.g. pilot price; `target` = exact price string / decision id

Deploy rules stay strict: type `deploy` ⇒ `command` must be `npm run deploy:worker` and `target` full 40-char SHA.

### UX details

- Filter chips: All / Deploy / Ads / Outreach / Pricing / Money / Other.
- Deep link from Home “N pending” into this inbox.
- Mobile-friendly tap targets (owner uses phone).

### Acceptance

- [ ] All pending approvals decidable from one Approvals screen.
- [ ] Deploy cards show full SHA + required command.
- [ ] New types `ad`, `outreach_draft`, `pricing` requestable via API and visible with correct labels.
- [ ] Denied/approved items no longer clutter the inbox; consume rules unchanged.

---

## Out of scope this branch (do not build)

- Task “done + proof” enforcement and 48h Working flags (item 4) — optional: show existing `stale` from `/summary` only if free.
- DM queue 40-minute timer (item 5).
- Content calendar (item 6).
- Live read-only GA4 / Search Console daily connector beyond current GSC cron; Stripe/billing MRR sync (item 7) — leave metric names + manual entry only.
- Website form → CRM production wiring (CODING_PROMPT_4).
- Production Access / prod Worker cutover.

## Verification and stop

1. `git fetch` / report start SHA; branch e.g. `feat/pipeline-scorecard-approvals`.
2. Update `openapi.yaml`, `schema.sql` (and migration snippet if ALTER needed), `src/app.js`, `src/ui.html` / `src/ui.js`, tests under `test/` for new status + approval types + scorecard daily shape.
3. Run existing tests; add focused tests for `CALL_BOOKED`, daily scorecard assembly, and approval type validation.
4. Manual staging checklist (after Colton OK to deploy staging SHA):
   - Pipeline: create/update lead status through call booked
   - Scorecard: enter a manual `ga4_form_leads` for today; see row
   - Approvals: request `pricing` + `outreach_draft` + deploy-shaped approval; approve/deny from inbox
5. Open PR with: summary, screenshots or API samples (redact PII), migration plan **unapplied to prod**, open questions (timezone, whether `NEEDS_REVIEW` shares the New column, MRR reconcile).
6. **STOP.** Ask Colton for: staging deploy exact-SHA approval; whether to apply D1 migration on staging; MRR fact to mark verified.

## Open questions for Colton (answer in PR, do not guess)

1. Confirm sales status set: is `INTERESTED` kept as its own column or a tag under Replied?
2. Scorecard timezone: America/Bogota vs UTC day boundaries?
3. Which MRR is FACT for the banner clear: $200 or $400 (or neither until Dec 4 reconcile)?
4. Should form ingest wait for CODING_PROMPT_4, or land a staging-only `/leads/ingest` now?
