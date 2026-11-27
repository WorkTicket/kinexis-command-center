# Current task

## Goal
Operational staging for Command Center; freeze major features.

## Status
GitHub private repo live. Staging Worker + D1 up, facts/roles seeded, backup verified. CRM apply blocked until Cloudflare Access.

## Done
- Private repo `WorkTicket/kinexis-command-center` pushed (`main`)
- Staging D1 + schema + deploy (`kinexis-ops-api-staging`)
- Owner + 17 employees seeded; tokens in `.local/` (not git)
- `npm run backup:staging` fixed for Windows and verified

## Next (exact)
1. Cloudflare Zero Trust Access on staging host → set `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD` in `wrangler.jsonc` staging vars → redeploy staging
2. Apply CRM: `KX_TOKEN=… node scripts/import-crm.mjs migration/.../KINEXIS_Lead_CRM.xlsx --apply --url https://kinexis-ops-api-staging.coltonwehr.workers.dev --batch crm-2026-11-27`
3. Paste employee install lines (tokens from `.local/employee-tokens.json`); run T-003 per agent
4. Optional: custom domain `ops-staging.kinexisdigital.com`
5. Production only after explicit owner OK

## Blockers
- Access not configured (gate for CRM/board import)
- Employee ChatGPT/Grok/Claude install is manual paste
