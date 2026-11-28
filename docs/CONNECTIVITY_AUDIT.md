# Connectivity audit — zero additional cost

Date: 2026-11-27 (revised for **$0 additional monthly budget**)  
Rule: do not assume features; cite evidence; do not fabricate successful integrations.  
**No paid OpenAI / Anthropic / xAI APIs. No $25 orchestration spend.**

Primary staging API (Bearer): `https://ops-staging.kinexisdigital.com`  
Dashboard (Access): `https://ops-staging.kinexisdigital.com/app`  
Repo: private `WorkTicket/kinexis-command-center`.

---

## Constraint

| Item | Policy |
|------|--------|
| Additional monthly budget | **$0.00** |
| Paid API orchestration | **Removed from roadmap** |
| Existing Grok Bot / ChatGPT Plus / Claude Free / Cursor / Cloudflare | **In scope** |
| Complete unattended autonomy for all 17 seats | **Not required**; Modes A/B/C OK |

---

## Matrix (subscription only)

| Platform | External HTTP to Ops | Credential store | Scheduled unattended | Autonomous `/sync`? | Extra $ beyond existing sub |
|----------|----------------------|------------------|----------------------|---------------------|-----------------------------|
| **ChatGPT Plus** GPT Actions | Yes (OpenAPI + Bearer) | Action API key | **No for GPTs** — “Scheduled tasks do not support GPTs” | Interactive: **possible**. Scheduled GPT: **unsupported** | $0 if Actions only |
| **ChatGPT** schedules / Projects | Varies; not the same as GPT Actions | N/A / project | Schedules ≠ GPTs | Useful Mode B/C deliverables possible without Actions | $0 |
| **OpenAI Agents / API** | Yes | API keys | Yes | Yes | **Not authorized** (paid) |
| **Grok Bot** (MCP / Automations / webhooks) | Via custom MCP / connectors | Connector secrets | **Yes** (if live-verified) | **Primary Mode A candidate** — must live-test our Bot, not chat UI | Subscription; **no** `api.x.ai` |
| **Claude Free** | MCP / connectors if available on free | Connector secrets | Often limited on free | Mode B/C + batched review queue preferred | **No** Pro / Messages API |
| **Cursor** | Native workspace HTTP | `.local/` | Owner/agent/CI runs | Engineering seat yes | Existing Cursor only |

Sources (2026-11-27): OpenAI scheduled tasks help (GPTs unsupported); GPT Actions auth docs; xAI Grok Automations / connectors / webhooks; Claude Code MCP / scheduled tasks (plan-dependent).

---

## Classification vocabulary

| Class | Meaning |
|-------|---------|
| `scheduled_autonomous` | Unattended schedule wrote with agent identity (Mode A) |
| `interactive_direct` | Human opened chat; model called Actions/MCP once (Mode B-ish) |
| `semi_autonomous` | Center prepared work; owner triggered run |
| `batched_relay` / `manual_relay` | Workpack or single-packet copy/paste (Mode C) |
| `unavailable` / `unverified` / `disabled` | Cannot connect / not proven / off |
| ~~`orchestrated_api`~~ | **Deprecated** — paid Worker→provider dispatch not on roadmap |

API `scripts/t003-staging.mjs` = plumbing only. Never equals `scheduled_autonomous`.

---

## Staging auth (Actions-ready)

Access protects **`/app` only**. Agent paths accept Bearer alone.

Verified: `/app` → Access 302; `/health` 200; `/me` + `/sync` with employee Bearer 200; workers.dev 404.

---

## Recommended path ($0 only)

### Phase Z0 — Grok Bot first (next)

Evidence pack: [GROK_BOT_INVESTIGATION.md](./GROK_BOT_INVESTIGATION.md) (vendor Bot routines + MCP + webhooks documented; **our Bot unverified**).

1. Inspect **actual** Grok Bot: MCP tools, routines, webhook triggers, outbound HTTP.  
2. Wire tools to BASE `/sync`, `/tasks/...`, `/queue` with `grok` Bearer in connector secrets.  
3. Live T-003 interactive, then scheduled if supported.  
4. Record exact class; never invent success.

### Phase Z1 — ChatGPT Plus specialists

1. Prefer interactive GPT Actions for SEO → Sales → QA.  
2. Preserve 14 projects + existing schedules for Mode B deliverables.  
3. Where Actions unavailable: Relay tab workpack (`GET /admin/workpacks/chatgpt`) + bulk import.

### Phase Z2 — Claude Free reviewer

1. Batched review queue via `GET /admin/workpacks/claude` (includes pending decisions).  
2. Interactive MCP only if free tier allows; else Mode C.  
3. Queue consensus when review unavailable — never bypass.

### Phase Z3 — Cursor

Workspace `POST /sync` as `cursor` for engineering tasks; mark after recorded run.

### Explicitly deferred / rejected

- Paid Agents API / Messages API / `api.x.ai` orchestration  
- Former Phase S2 ~$25/mo design (see historical note in git; not active)

---

## Command Center features for hybrid ops

| Endpoint / UI | Purpose |
|---------------|---------|
| `GET /admin/workpacks/{grok\|chatgpt\|claude\|cursor}` | Consolidated daily packets + paste text |
| `POST /admin/workpacks/import` | Bulk structured results (`relayed_by=batched-relay`) |
| `GET /admin/zero-cost` | Mode counts + `additional_monthly_cost_usd: 0` |
| Dashboard **Relay** tab | Copy workpack, import bulk, review queue, status |

Deterministic Cloudflare work (leases, dedupe, KPIs, consensus math) stays in Workers/D1 so AI is not paid to do admin.

---

## Live status (do not invent)

| Employee / platform | Live class | Evidence |
|---------------------|------------|----------|
| **Grok Bot** | **`interactive_direct:2026-11-28`** | MCP; Board + audit `POST /sync` 342 |
| **Cursor** | **`interactive_direct:2026-11-28`** | Workspace; Board + audit `POST /sync` 381 |
| **ChatGPT SEO Project** | Owner T-003 pending | Existing Project + addendum + Relay; task `T003-SEO-20261128-UZ2W`. **No duplicate GPT** unless owner approves later |
| Claude Free | Prepared | Task `T003-CLAUDE-20261128-3I0U`; MCP or Relay |
| QA / Sales Projects | Prepared | Tasks ready; addendum+Relay after SEO |
| Remaining 11 ChatGPT Projects | Unverified | Same addendum pattern |

ChatGPT path: **preserve Projects**; Command Center is coordination layer. Custom GPT Actions not used in SEO pilot.
Webhook CF secrets: skipped (optional).
