# Migration report — Command Center package

Date: 2026-11-27  
Package: `command_center_migration_2026-11-27.zip` → `migration/command_center_migration_2026-11-27/`  
Code HEAD at review: `3421ee7` (+ local import-rule fixes)  
Authority guide: package `MANIFEST.md` / `manifest.json`

## Package intake

| Item | Result |
|------|--------|
| Files | 391 extracted (389 + manifests) |
| Secret scan (package) | Clean; 26 vault refs already redacted by Grok |
| CRM Leads tab | 37 rows previewed |
| Howe Plumbing | Excluded (0 import rows) |
| Ace L002 | Kept score 90 + flagged |
| Studio 3 L004 | Phone-only; email stripped |
| L017 | Marked no-channel → API will hold as NEEDS_REVIEW |
| Luke Parriott L034 | **Forced DO_NOT_CONTACT** via `scripts/import-rules.json` (CRM wrongly DM_ELIGIBLE) |
| Last-post dates | Missing in CRM → no imported lead is DM-queueable until Page check |

**Dry-run only.** Nothing written to D1. Apply only against staging after Access is live:

```bash
KX_TOKEN=… node scripts/import-crm.mjs migration/command_center_migration_2026-11-27/01_crm/KINEXIS_Lead_CRM.xlsx --apply --url https://STAGING-URL --batch crm-2026-11-27
```

## Conflicts handled or deferred

| Conflict | Action |
|----------|--------|
| MRR $200 vs old $400 seed | Keep **$200 unverified** until billing reconcile (`seed-facts.mjs` already corrected) |
| Old $500/$2000 pricing in social assets | Do not import as facts; archive only |
| Free audit vs homepage preview | Authoritative fact: homepage preview only |
| `/lp/get-a-website` | Treat as retiring; do not prioritize indexing |
| Batches 03–06 not in CRM | **Pending second import** after CRM apply |
| Agent Board | Partial/current files present; archive marked PARTIAL — import as archive, then selective activate |
| Browser Chrome vs Firefox | Fact: Facebook only in Colton Firefox profile |
| Client billing records | Missing for A1/Preferred/Manos — case studies only |
| Live routines | `06_routines/routines_status.md` dated 25 Nov — inventory before enabling CC routines |

## Still to import (order)

1. CRM Leads (dry-run done) → staging apply  
2. DNC CSV already encoded in import rules; also POST suppressions if needed after apply  
3. Markdown lead batches 03–06 (merge/dedupe)  
4. Board: `05_agent_board/agent_board_current.md` via `import-board.mjs` (preview first)  
5. Facts from `08_business/facts/SYSTEM_INVENTORY_2026-11-25.md` (unverified until confirmed)  
6. GSC snapshots from `07_gsc` as metrics with proof paths (label stale if lagging)  
7. Experiments from CRM Experiment Log + `08_business/experiments`  
8. Routines inventory only — **do not enable** until cutover plan  

## GitHub

Remote configured: `https://github.com/WorkTicket/kinexis-command-center.git`  
Push status: **blocked** — `Repository not found` (create empty **private** repo under WorkTicket with that exact name, no README, then re-run `git push -u origin main`).  
Secret scan of source tree before push: **CLEAN**.  
`migration/` is gitignored (PII / business data stays local).

## Cloudflare staging (reconciled names)

| Resource | Existing docs | Proposed (owner request) | Decision |
|----------|---------------|--------------------------|----------|
| Worker | `kinexis-ops-api-staging` | `kinexis-ops-staging` | **Keep `kinexis-ops-api-staging`** (matches `wrangler.jsonc`) |
| D1 | `kinexis-ops-staging` | `kinexis-ops-staging` | Align |
| Staging host | workers.dev or custom | `ops-staging.kinexisdigital.com` | Add custom domain after Worker exists |
| Production host | — | `ops.kinexisdigital.com` | After staging verification only |
| Access | Empty vars in wrangler | Zero Trust | Required before data import apply |

See `docs/STAGING_SETUP.md` and `docs/EMPLOYEE_INSTALL.md`.
