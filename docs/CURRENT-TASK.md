# Current task

## Goal
Operational staging for Command Center; freeze major features.

## Status
Staging fully wired: GitHub, Worker, D1, Access, custom domain, CRM applied.

## Done
- Private repo `WorkTicket/kinexis-command-center`
- Staging D1 + Worker + facts/roles + backup
- Zero Trust org `kinexis.cloudflareaccess.com`
- Access app on `ops-staging.kinexisdigital.com` (AUD in staging vars)
- CRM batch `crm-2026-11-27` (37 leads); board archive (2 lines, no activate)
- Owner Access JWT enforced; employee tokens still work on workers.dev
- Tokens/secrets in `.local/` only

## Next (exact)
1. Sign into https://ops-staging.kinexisdigital.com/app with Colton email (Access)
2. Paste employee install lines from `employees/*.md` + tokens in `.local/employee-tokens.json`; run T-003
3. Optional: import lead batches 03–06 / GSC metrics / experiments per `MIGRATION_REPORT.md`
4. Production only after explicit owner OK

## Notes
- API automation against Access host: `.local/access-service-token.json` (CF-Access-Client-Id/Secret)
- Prefer workers.dev for employee Bearer API until T-003; UI via Access host
