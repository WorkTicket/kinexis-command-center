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

Remote: `https://github.com/WorkTicket/kinexis-command-center.git` (private)  
Push status: **live** — `main` at staging wire-up (`9c28796`+) after migration intake.  
Secret scan of source tree before push: **CLEAN**.  
`migration/` and `.local/` are gitignored (PII / tokens stay local).

## Cloudflare staging (reconciled names)

| Resource | Existing docs | Proposed (owner request) | Decision |
|----------|---------------|--------------------------|----------|
| Worker | `kinexis-ops-api-staging` | `kinexis-ops-staging` | **Keep `kinexis-ops-api-staging`** (matches `wrangler.jsonc`) |
| D1 | `kinexis-ops-staging` | `kinexis-ops-staging` | Align |
| Staging host | workers.dev or custom | `ops-staging.kinexisdigital.com` | Add custom domain after Worker exists |
| Production host | — | `ops.kinexisdigital.com` | After staging verification only |
| Access | Empty vars in wrangler | Zero Trust | **Still required** before CRM/board apply |

### Staging progress (2026-11-27)

| Step | Status |
|------|--------|
| D1 `kinexis-ops-staging` | Created `b13f47e7-e759-4696-be04-939bc0ad8fbb`; schema applied |
| Worker `kinexis-ops-api-staging` | Deployed → `https://kinexis-ops-api-staging.coltonwehr.workers.dev` |
| Owner token | Registered; stored in `.local/staging-owner-token.txt` |
| Facts + 17 roles | Seeded; employee tokens in `.local/employee-tokens.json` |
| `cursor` mode | `configured` |
| Backup | Verified (`npm run backup:staging`) |
| Cloudflare Access | Org `kinexis.cloudflareaccess.com`; app AUD wired in staging vars |
| Custom host `ops-staging.kinexisdigital.com` | Attached + Access-gated (login required) |
| CRM apply | Batch `crm-2026-11-27` — 37 leads imported |
| Board | Archive-only import (2 lines); not activated |
| Production deploy | Blocked until owner OK |

See `docs/STAGING_SETUP.md` and `docs/EMPLOYEE_INSTALL.md`.
