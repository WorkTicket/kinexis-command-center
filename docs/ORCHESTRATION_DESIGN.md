# Hybrid orchestration — zero additional cost

Status: **active design constraint**. Approved additional monthly budget: **$0.00**.

Paid provider orchestration (OpenAI / Anthropic / xAI API keys, ~$25/mo plan) is **removed from the implementation roadmap**. Do not purchase keys, activate paid APIs, or upgrade plans without explicit owner authorization.

## Objective

Maximize value from **existing** subscriptions and infrastructure:

| Resource | Role |
|----------|------|
| **Grok Bot** | Primary automation / operations coordinator (inspect real Bot MCP, routines, webhooks — not chat-only assumptions) |
| **ChatGPT Plus** | 14 specialist projects + existing scheduled routines (preserve; no separate OpenAI API account) |
| **Claude Free** | Independent reviewer for high-risk / architecture / anti-sycophancy (batch reviews; no Claude Pro / Anthropic API) |
| **Cursor** | Engineering, tests, security, deploys within existing allowance |
| **Cloudflare Workers + D1** | Deterministic admin: queues, leases, retries, dedupe, CRM/KPI/consensus math, notifications, audit |
| **GitHub, Drive/Docs, Python lead systems** | Existing tools only |

**Additional monthly budget:** OpenAI API $0 · Anthropic API $0 · xAI API $0 · extra subscriptions $0 · extra infra $0 → **Total +$0.00**.

The Command Center itself must do routine administrative work so AI usage is reserved for judgment and craft.

## Operating modes (not all-or-nothing)

| Mode | Name | Behavior |
|------|------|----------|
| **A** | Autonomous | Employee retrieves/completes via supported existing integrations (e.g. Grok Bot MCP + schedule) |
| **B** | Semi-autonomous | Center prepares assignments; owner triggers employee in existing subscription |
| **C** | Batched manual relay | Center consolidates one platform workpack; owner pastes once and imports one structured response |

Always label work as verified autonomous, interactive/direct, semi-autonomous, or batched/manual. Never fabricate connectivity.

## Cloudflare deterministic layer (preferred for non-AI work)

Within existing allowances, software handles:

- Scheduled task creation, assignment, queues, leases, retries, duplicate detection, dependencies  
- CRM dedupe, lead scoring, KPI and consensus vote calculations  
- Approval enforcement, sync, notifications, audit logs  
- Daily summaries, stalled-task detection  
- Platform workpacks (`GET /admin/workpacks/:platform`) and bulk import (`POST /admin/workpacks/import`)  
- Cost policy status (`GET /admin/zero-cost` → `additional_monthly_cost_usd: 0`)

## AI platform responsibilities

### 1. Grok Bot — primary automation candidate

Investigate **our** Grok Bot environment (MCP, automations, webhooks, external HTTP). Responsibilities where capabilities permit: pull pending tasks, lead discovery/qualification, assignments, monitor/stall detection, evidence submission, request reviews, daily ops summaries, trigger supported workflows.

**Next investigation:** live Grok Bot connectivity (T-003). Prefer subscription Bot features over `api.x.ai`. See [GROK_BOT_INVESTIGATION.md](./GROK_BOT_INVESTIGATION.md).

### 2. ChatGPT Plus — specialist workforce

Preserve 14 projects and schedules. Connect via Actions (interactive), connectors, Drive/Docs packets, structured workpacks, supported MCP if available.

Recognize: **Projects ≠ scheduled tasks ≠ custom GPTs**. Documented constraint: scheduled tasks do **not** support GPTs. If schedules cannot call Actions, use Mode B/C for useful deliverables. No paid OpenAI API account.

### 3. Claude Free — independent reviewer

Use sparingly: consensus assessments, high-risk decisions, architecture/security reviews, anti-sycophancy, challenging assumptions. Prefer a **consolidated review queue** in one session. Queue decisions when review is unavailable — **never bypass** consensus. No Claude Pro / Anthropic API.

### 4. Cursor — engineering seat

Command Center, website improvements, GitHub, tests, security fixes, Cloudflare deploy — within existing Cursor usage.

## Consensus (unchanged under $0)

Preserve L0–L4, independent assessments, cross-family review where required, blind reviews, evidence, material objections, risk-based approvals, anti-sycophancy, outcome tracking. If a required independent review cannot run within free limits, **queue** — do not skip.

## Dashboard support (zero-cost ops)

Relay tab:

- Platform workpacks (Grok / ChatGPT / Claude / Cursor) with one-click copy  
- Bulk structured result import  
- Pending independent review queue (Claude pack)  
- Employee integration mode + `$0` additional cost badge  

## Explicitly not on the roadmap

- ~$25/mo paid API dispatcher  
- Server-side `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `XAI_API_KEY` for orchestration  
- Upgrading Claude Free → Pro or ChatGPT → API solely for automation  

## Acceptance

System operates on existing subscriptions; automates what capabilities allow; minimizes owner intervention via Modes A–C; preserves security/consensus; discloses limitations; **+$0.00** additional monthly operating cost.
