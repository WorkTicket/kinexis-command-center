# Integration status (secure activation)

Date: 2026-11-27  
Primary URL: `https://ops-staging.kinexisdigital.com`  
workers.dev: disabled  

**Budget:** additional monthly cost **$0.00**. Paid API orchestration removed from roadmap. See [ORCHESTRATION_DESIGN.md](./ORCHESTRATION_DESIGN.md), [GROK_BOT_INVESTIGATION.md](./GROK_BOT_INVESTIGATION.md).

## Security

See [SECURITY_VERIFICATION.md](./SECURITY_VERIFICATION.md). Staging Access + workers.dev closure + scoped tokens + backup restore verified.

## Lead / outreach reconciliation

| Source | Count / note |
|--------|----------------|
| CRM import `crm-2026-11-27` | **37** leads in D1 |
| Lead batches `02_lead_batches` | IDs L001–L036 referenced; **no IDs outside CRM** |
| Outreach `03_outreach` | 15 lead IDs referenced; all already in CRM |
| DNC CSV | **L034** only; imported as `DO_NOT_CONTACT` + `dnc` row |
| Conflicts | L034 CRM said DM_ELIGIBLE → forced DNC (documented) |
| Unresolved | No last-post dates → DM queue blocked until Page checks |

Dry-run issues unchanged from migration report (Ace L002 score, Studio3 L004 phone-only, L017 no channel).

## Agent Board

| File | Parser lines | Action |
|------|--------------|--------|
| `agent_board_current.md` | **2** (`KX-FB-001`, `QA-WEEKLY-02`) | Archived earlier |
| `agent_board_pre_reset_full_copy.md` | **20** open-ish IDs | Archived (no `--activate`) |
| `agent_board_archive_PARTIAL.md` | **0** | Empty / unusable |
| Google Doc history | Not exported | **Blocker** for complete board |

Why only two lines from “current”: parser requires pipe-separated lines with IDs like `KX-FB-001`. Most of the current file is prose / bullet lists, not board lines. Do **not** activate historical tasks until full Google Doc export is ingested.

## API-side T-003 (not live platform connectivity)

Script: `scripts/t003-staging.mjs` (Access service token + Bearer).

| Agent | Auth | Scope denials | `/sync` | Live platform T-003 |
|-------|------|---------------|---------|---------------------|
| synthetic restricted | PASS | PASS | PASS | n/a |
| grok | PASS | PASS | PASS | **`interactive_direct:2026-11-28`** (live Bot MCP; routine pending first unattended run) |
| seo | PASS | PASS | PASS | **Pending** (Actions / workpack) |
| sales | PASS | PASS | PASS | **Pending** |
| qa | PASS | PASS | PASS | **Pending** |
| claude | PASS | PASS | PASS | **Pending** (batched Free review) |
| remaining 12 | tokens exist | not yet batch-tested | not yet | Mode B/C OK under $0 |

Classification: do **not** mark connected from API script alone. Record `t003.<id>` only after platform evidence. Classes: `scheduled_autonomous` / `interactive_direct` / `semi_autonomous` / `batched_relay` — never `orchestrated_api`.

## Zero-cost hybrid ops

| Feature | Status |
|---------|--------|
| `GET /admin/workpacks/{platform}` | Implemented |
| `POST /admin/workpacks/import` | Implemented |
| `GET /admin/zero-cost` | Implemented (`additional_monthly_cost_usd: 0`) |
| Dashboard Relay tab | Implemented |
| Grok Bot MCP proxy Worker | Not built yet (optional; CF-only, no model API) |

## Employee install (Group 1 first)

Packets (no secrets): `employees/{grok,cursor,qa,compliance,seo,sales,claude}.md` + shared `employees/CONSTITUTION.md`.

Credentials: `.local/employee-tokens.json` (gitignored).

BASE: `https://ops-staging.kinexisdigital.com`  
Agent API: employee `Authorization: Bearer …` only (Access protects `/app` dashboard, not `/sync`).  

If a platform cannot call HTTP → Mode C Relay workpack.

## Cross-platform consensus / live evals

**Not started.** Requires real independent responses from Grok, a ChatGPT specialist, and Claude through the Command Center — not simulated. Blocked on Group-1 platform T-003.

## Production

Blocked. No production deploy without explicit owner approval after launch gates.
