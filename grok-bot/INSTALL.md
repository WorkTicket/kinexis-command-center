# Step 1 complete package — Connect Grok Bot (owner actions)

Cursor has implemented the MCP gateway, audit endpoints, T-003 preparer, skill/routine text, and webhook tick. **Only you can click inside Grok Bot.**

**Budget:** $0 additional. No paid APIs. Staging only. No production.

---

## A. Exact values to enter (copy)

| Item | Exact value |
|------|-------------|
| MCP URL | `https://ops-staging.kinexisdigital.com/mcp` |
| MCP auth | Bearer = **grok** token from `.local/employee-tokens.json` |
| Connector name | `Kinexis Ops` |
| Skill name | `Kinexis Ops sync` |
| Routine name | `Kinexis Ops tick` |
| Schedule (first) | Weekdays 8:00 AM America/Bogota |
| Dashboard | `https://ops-staging.kinexisdigital.com/app` |
| **Current T-003 task** | `T003-GROK-20261128-3QBZ` (already on staging Board, owner `grok`) |
| Audit check | Dashboard Board on that task, or `GET /admin/grok/audit` after Access login |

Skill body: open `grok-bot/SKILL_kinexis_ops_sync.md`  
Standing instructions: `grok-bot/EMPLOYEE_INSTRUCTIONS.md`  
Routine text: `grok-bot/ROUTINE_ops_tick.md`  
MCP detail: `grok-bot/MCP_SETTINGS.md`

---

## B. Grok Bot UI — do this in order

### 1) MCP connector

1. Open your **existing Grok Bot** (not only grok.com chat).
2. Open **Connect apps** / **Connectors**.
3. **New Connector → Custom**.
4. Server URL: `https://ops-staging.kinexisdigital.com/mcp`
5. Auth: paste **grok** employee Bearer token (never the owner token).
6. Save. Confirm tools listed: `ops_sync`, `ops_queue`, `ops_packet`, `ops_facts`, `ops_me`, `ops_propose_decision`.

### 2) Standing instructions

Paste the contents of `EMPLOYEE_INSTRUCTIONS.md` into the Bot’s system / standing instructions.

### 3) Save the skill

In Bot chat, ask:

> Save the process in the following text as a private skill named “Kinexis Ops sync”:  
> *(paste SKILL_kinexis_ops_sync.md)*

Enable the skill for this Bot under Connect apps → Private skills if needed.

### 4) Interactive T-003 (required before schedule)

Cursor prepares task id like `T003-GROK-…` on staging (see section C). Then in Bot chat:

> Using MCP Kinexis Ops only: (1) ops_me (2) ops_sync {} (3) ops_packet for task T003-GROK-20261128-3QBZ (4) ops_sync with update status Working, done “Received T-003 synthetic assignment from Grok Bot UI”, proof_label UNVERIFIED (5) report tool success. Do nothing else.

**Pass criteria:**

- Board shows update on that task from **`grok`**
- `GET /admin/grok/audit` shows recent `POST /sync` (or `/tasks/...`) for agent `grok`
- Fact to record later: `t003.grok=interactive_direct:<ISO date>`

### 5) Scheduled / unattended test

1. Create routine per `ROUTINE_ops_tick.md` (weekday 8:00 Bogotá).
2. Prefer **Test** once, then wait for next scheduled slot **without touching the session**.
3. Optional webhook: add webhook trigger; give URL + key to Cursor to set Wrangler secrets (`GROK_BOT_WEBHOOK_URL`, `GROK_BOT_WEBHOOK_KEY`) — Cursor can set secrets if you paste values in a secure channel, never in git.
4. After unattended run: audit again → if update appears without you: `t003.grok=scheduled_autonomous:<ISO date>`.

### 6) Primary coordinator mode

Only after interactive (and preferably scheduled) pass, tell Cursor to set profile:

- `integration_mode`: `scheduled_autonomous` or `interactive_direct` (exact class proven)
- Role remains Grok Operations Coordinator

Do **not** mark autonomous if only Mode C relay worked.

---

## C. What Cursor already does for you

| Item | Status |
|------|--------|
| Public MCP at `/mcp` on staging Worker | Implemented |
| Tools → Ops `/sync`, queue, packet, facts, decisions | Implemented |
| Audit via existing `audit` table + `/admin/grok/audit` | Implemented |
| `POST /admin/grok/tick` webhook wake | Implemented (needs secrets) |
| Daily cron attempts webhook if secrets set | Implemented |
| `scripts/prepare-grok-t003.mjs` creates synthetic task + verifies grok plumbing | Implemented |
| Skill / routine / install files | This folder |

---

## D. If MCP cannot be added in your Bot UI

Use dashboard **Relay → Grok → Load workpack → Copy**, paste into Bot, return JSON, **Import bulk**. Class: `batched_relay`. Still $0; not autonomous.

---

## E. Do not

- Buy xAI / OpenAI / Anthropic API
- Put owner token in Grok
- Deploy production
- Claim success without Board + audit evidence
