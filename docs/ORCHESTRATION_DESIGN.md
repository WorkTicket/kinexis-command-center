# Minimal provider-neutral orchestration layer (design only)

Status: **design — not activated**. No paid API keys purchased or stored until owner approval.

Reuses: Cloudflare Worker (`kinexis-ops-api-staging`), D1, employee profiles, task leases, `/sync`, consensus engine, `openapi.yaml` contracts.

## Goal

Dispatch Command Center work to model providers when **subscription scheduled GPT Actions cannot**, without forcing daily manual relay for 17 seats.

## Components

| Piece | Responsibility |
|-------|----------------|
| **Dispatcher** (Worker cron + `POST /admin/orchestrate/tick`) | Select due leases/routines; enforce budgets; enqueue jobs |
| **Provider adapters** | `openai`, `anthropic`, `xai` — chat/completions or responses + tool/function calling to Ops tools |
| **Credential vault** | Wrangler secrets: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `XAI_API_KEY` (server-side only) |
| **Run record** | D1 `orchestrate_runs` — agent_id, model_id, provider, prompt_hash, tokens_in/out, cost_usd, status, task_ids, idempotency_key |
| **Retry / timeout** | Max 2 retries; 60s soft timeout; exponential backoff; poison → `manual_relay` |
| **Dedup** | Idempotency key `orch:{agent}:{task}:{rev}`; honor existing `idem` table |
| **Leases** | Existing 4h task lease; dispatcher never steals leased work |
| **Model identity** | Persist `model` + `model_family` on assessments/events; reject spoofed family (existing consensus rules) |
| **Usage / budgets** | Per-agent daily + account monthly USD caps; hard stop when exceeded |
| **Emergency stop** | Existing `/halt` + new `settings.orchestrate=off` |
| **Fallback** | On failure → leave task owned; surface packet for manual relay |

## Dispatch loop (one tick)

1. If halted or `orchestrate=off` → exit.
2. Spend check: month-to-date cost vs cap (default **$25**).
3. For each enabled agent with `integration_mode` in (`orchestrated_api`,`direct_verified`):
   - `POST /sync` as that agent (server uses stored token hash path / internal invoke) **or** fetch packet via DB.
   - If `do_next` empty → skip.
   - Call provider with system=constitution+guide excerpt, user=packet JSON, tools=`syncRun`/`postTaskEvent`/…
   - Execute tool calls against Ops with employee token.
   - Write run record + audit.
4. Cap concurrent provider calls (e.g. 2) to control spend/latency.

## What not to build

- Browser automation / session-cookie capture
- Shared owner `*` token inside providers
- Auto-DM, auto-publish, auto-spend, auto-prod-deploy tools

## Cost model (explicit assumptions)

Assumptions per **one agent execution**:
- Input: **4,000 tokens** (constitution snippet + packet + facts)
- Output: **1,200 tokens** (reasoning + structured update)
- Mix for costed “default stack”: **70% GPT-5 mini**, **20% Claude Haiku 5.5 (≤100k)**, **10% grok-4.3** (ops)
- Prices (vendor pages, 2026-11-27):

| Model | Input $/MTok | Output $/MTok | Source |
|-------|--------------|---------------|--------|
| gpt-5-mini | 0.25 | 2.00 | OpenAI pricing |
| claude-haiku-5-5 (≤100k) | 0.10 | 0.50 | Anthropic pricing |
| grok-4.3 (<200k) | 1.25 | 2.50 | xAI models docs |

Cost per execution ≈  
`0.7*((4k/1e6)*0.25+(1.2k/1e6)*2) + 0.2*((4k/1e6)*0.10+(1.2k/1e6)*0.50) + 0.1*((4k/1e6)*1.25+(1.2k/1e6)*2.50)`  
≈ **$0.00255** (≈ **0.26¢**) per run under these assumptions.

### Volume estimates (API only; excludes Cloudflare)

| Executions / day | / month (×30) | Est. API $ / month |
|------------------|---------------|--------------------|
| 10 | 300 | **~$0.77** |
| 25 | 750 | **~$1.91** |
| 50 | 1,500 | **~$3.83** |
| 100 | 3,000 | **~$7.65** |

**$25/month ceiling** ≈ **~9,800** blended executions/month (~327/day) under the same assumptions — before consensus triples.

### Consensus premium

Cross-model decision (3 families × 1 assessment each) ≈ **3×** single execution → ~**$0.0077**/decision under the same token assumptions.  
Reserve consensus for consequential decisions; use software + single-agent for CRM/KPI/routine drafts (per operating policy).

### Heavier / wrong-model risk

If every run used **Claude Sonnet 5.5** ($2 / $10 per MTok):  
`(4k/1e6)*2 + (1.2k/1e6)*10` ≈ **$0.020**/run → 100/day ≈ **$60/month** (breaks $25 cap). Dispatcher must pin cheap defaults and require approval to enable Sonnet/Opus/Grok-4.7 for routine work.

---

## Activation gate (owner)

1. Approve monthly cap (proposed **$25**).
2. Approve which agents may use `orchestrated_api`.
3. Create provider keys; set via `wrangler secret` (never commit).
4. Ship behind `orchestrate=off` until first pilot agents pass dry-run on synthetic tasks.

## Interim without paid APIs

Prefer **Grok Automations + MCP** and **Claude scheduled MCP** for autonomous seats; ChatGPT specialists on **interactive Actions** or **manual relay** until Agents API / orchestration is approved.
