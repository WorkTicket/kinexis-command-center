# Integration status (secure activation)

Date: 2026-11-27  
Primary URL: `https://ops-staging.kinexisdigital.com`  
workers.dev: disabled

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

| Agent | Auth | Scope denials | `/sync` | Live ChatGPT/Grok/Claude scheduled T-003 |
|-------|------|---------------|---------|------------------------------------------|
| synthetic restricted | PASS | PASS | PASS | n/a |
| grok | PASS | PASS | PASS | **Pending** |
| seo | PASS | PASS | PASS | **Pending** |
| sales | PASS | PASS | PASS | **Pending** |
| qa | PASS | PASS | PASS | **Pending** |
| claude | PASS | PASS | PASS | **Pending** |
| remaining 12 | tokens exist | not yet batch-tested | not yet | **Pending** |

Classification rule: do **not** mark `direct_verified` from role seed or API-side script alone. Record `t003.<id>` facts only after platform evidence per `T003_TEST_PLAN.md`.

## Employee install (Group 1 first)

Packets (no secrets): `employees/{grok,cursor,qa,compliance,seo,sales,claude}.md` + shared `employees/CONSTITUTION.md`.

Credentials: `.local/employee-tokens.json` + Access client pair in `.local/access-service-token.json`.

BASE: `https://ops-staging.kinexisdigital.com`  
M2M headers required: `CF-Access-Client-Id`, `CF-Access-Client-Secret`, plus employee `Authorization: Bearer …`.

If a platform cannot send Access headers → **manual relay** until Actions/custom headers work.

## Cross-platform consensus / live evals

**Not started.** Requires real independent responses from Grok, a ChatGPT specialist, and Claude through the Command Center — not simulated. Blocked on Group-1 platform T-003.

## Production

Blocked. No production deploy without explicit owner approval after launch gates.
