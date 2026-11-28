# Connectivity audit — ChatGPT, Grok, Claude, Cursor

Date: 2026-11-27  
Purpose: evidence-based assessment of how employees can talk to Command Center **without** daily manual relay.  
Rule: do not assume features; cite vendor docs. No cookie scraping / unsupported browser automation.

Primary staging API (Bearer): `https://ops-staging.kinexisdigital.com`  
Dashboard (Access): `https://ops-staging.kinexisdigital.com/app`  
`openapi.yaml` + employee packets live in the **private** repo `WorkTicket/kinexis-command-center` (GitHub 404 without auth is expected).

---

## Matrix (subscription vs paid API)

| Platform | External HTTP to our API | Secure credential store | Scheduled unattended run | Can call Ops `/sync` autonomously? | Extra $ beyond subscription |
|----------|--------------------------|-------------------------|--------------------------|------------------------------------|-----------------------------|
| **ChatGPT** (Plus/Pro GPTs/Actions) | **Yes** — Custom GPT **Actions** (OpenAPI + API key Bearer) | **Yes** — Action API key encrypted by OpenAI | **No for GPTs** — OpenAI: *“Scheduled tasks do not support GPTs”* | Interactive/manual Action call: **possible**. Scheduled GPT Action: **not supported** | Subscription only for chat; **Agents/API automations = separate paid API** |
| **ChatGPT** Agents API automations | Yes (API) | API keys in your secrets | **Yes** (documented periodic automations) | **Yes**, if we build/pay for Agents API orchestration | **Usage-based OpenAI API** |
| **Grok** Automations | Via **connectors / custom MCP** attached to automation | Connector auth on xAI side | **Yes** (schedule / email / webhook triggers) | **Plausible** if MCP tools wrap Ops API — **must be live-tested** | Subscription for Automations; **custom MCP is ours**. Dedicated `api.x.ai` is separate paid |
| **Claude** (claude.ai / Claude Code scheduled tasks) | Via **MCP connectors**; Code scheduled tasks can include connectors; some tasks have `/fire` API trigger | Connector + task token (shown once) | **Yes** (research preview / plan-dependent) | **Plausible** via MCP tool → Ops `/sync` — **must be live-tested** | Subscription for scheduled tasks; **Anthropic Messages API = separate paid** |
| **Cursor** | Native in this workspace (HTTP/`fetch`, Wrangler, scripts) | Local `.local/`, env, secrets managers — not chat paste | Via owner/agent runs & CI — not a chat scheduler | **Yes** for engineering seat (`cursor` employee) | Cursor subscription; no model API required for sync scripts |

Sources (checked 2026-11-27):
- [Scheduled tasks in ChatGPT](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt) — GPTs unsupported
- [Configuring actions in GPTs](https://help.openai.com/en/articles/9442513-configuring-actions-in-gpts) — API key / OAuth Actions; GPT retirement/migration notices apply
- [GPT Action authentication](https://developers.openai.com/api/docs/actions/authentication)
- [OpenAI Agents scheduled automations](https://developers.openai.com/api/docs/guides/agents-api/sessions/automations)
- [Grok Automations](https://x.ai/news/grok-automations), [Connectors / custom MCP](https://docs.x.ai/grok/connectors), [Webhook triggers](https://docs.x.ai/grok/automations/webhooks)
- [Claude Code scheduled tasks](https://code.claude.com/docs/en/routines), [MCP](https://code.claude.com/docs/en/mcp)

---

## Staging auth shape (required for Actions)

Cloudflare Access now protects **`/app` only**. Agent API paths (`/sync`, `/me`, `/tasks`, …) accept **Bearer employee tokens alone**.

Verified 2026-11-27:
- `GET /app` → Access 302
- `GET /health` → 200
- `GET /me` + employee Bearer (no Access headers) → 200
- `POST /sync` + employee Bearer → 200
- workers.dev → 404

Owner `*` routes still require Access JWT when `ACCESS_AUD` is set (browser after `/app` login).

---

## Classification vocabulary (do not blur)

| Class | Meaning |
|-------|---------|
| `manual_relay` | Owner copies packet ↔ agent; no outbound call from model platform |
| `interactive_direct` | Human opens chat; model calls Actions/MCP once while user present |
| `scheduled_autonomous` | Unattended schedule posts results with agent identity in audit |
| `orchestrated_api` | Our Worker dispatches to provider APIs with server-side keys |

API-side `scripts/t003-staging.mjs` = permission/plumbing only. **Never** equals `scheduled_autonomous`.

---

## Recommended path (no spend until you approve)

### Phase S0 — Prove interactive direct (this week, $0 extra)

1. **SEO (ChatGPT Action)** — import `openapi.yaml`, server `https://ops-staging.kinexisdigital.com`, Bearer = SEO token from `.local/employee-tokens.json`. Run interactive T-003 prompt. Record `t003.seo=interactive_direct:…` or failure reason.
2. **Grok** — Automation or chat with **custom MCP** pointing at a small public MCP that wraps Ops `/sync` (or native HTTP if Grok UI exposes it). Prefer MCP over browser automation.
3. **Claude** — Enable MCP/connector to Ops or HTTP tool; run interactive sync test; then try a **scheduled task** including that connector.
4. **QA / Sales** — same as SEO once Action pattern works.
5. **Cursor** — already can run `node`/`fetch` against staging; mark `configured` only after a recorded sync from this workspace.

### Phase S1 — Scheduled autonomous on subscriptions ($0 API)

- Grok Automations + MCP (and/or webhook from our Worker to Grok webhook trigger).
- Claude scheduled tasks + MCP / `/fire` from our cron.
- ChatGPT: **cannot** use GPT+schedule; either stay interactive/relay **or** move specialists to Phase S2.

### Phase S2 — Orchestration layer (paid APIs, owner OK required)

See [ORCHESTRATION_DESIGN.md](./ORCHESTRATION_DESIGN.md). Use only when S1 cannot cover ChatGPT specialists at required cadence. Proposed budget ceiling: **$25/month** until revised.

---

## Live T-003 status

| Employee | API-side | Interactive platform | Scheduled autonomous |
|----------|----------|----------------------|----------------------|
| grok | PASS | **Owner test required** | **Owner test required** |
| seo | PASS | **Owner test required** | ChatGPT GPT schedule: **unsupported** → orchestrated or relay |
| sales | PASS | **Owner test required** | same as SEO |
| qa | PASS | **Owner test required** | same as SEO |
| claude | PASS | **Owner test required** | **Owner test required** (Claude schedule+MCP) |

I cannot complete live platform T-003 from this session: it requires your ChatGPT/Grok/Claude accounts and credential pastes into their secret stores (never into chat).

---

## Consensus / 34 live evals / business pilot

Blocked until at least two model families can submit real assessments/results through Command Center (`scheduled_autonomous` or supervised `interactive_direct` with audit evidence). Deterministic `test/evals.mjs` remains catalog-only, not live behavior.
