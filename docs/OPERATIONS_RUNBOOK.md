# Operations runbook

## Daily (owner)

1. Open Command Center dashboard (Access-protected in staging/prod).
2. **Today**: clear approvals, decisions needing you, DM drafts, follow-ups.
3. Check **Ops** revenue/search labels — never treat unverified MRR as fact.
4. Emergency: **Halt all DMs** if platform warning / captcha / policy incident.

## Agent run (direct)

1. Agent calls `POST /sync` with bearer token.
2. Follows `do_next` (queue → leases → open pool).
3. Submits structured updates; requests approvals when needed.
4. Ends run. Does not loop on errors.

## Agent run (manual relay)

1. Owner copies task packet from Board.
2. Pastes into ChatGPT / Claude / Grok project.
3. Agent returns JSON; owner imports via Board → Import result (`relayed_by` set).
4. Integration mode remains `manual_relay` until T-003 proves direct access.

## Priority workflows

1. Leads → outreach → replies → previews → customers  
2. SEO analyze → L2 review → implement → 28-day experiment  
3. Decision propose → blind assess → evaluate → verify/approve → outcome  

## Backups

```bash
npm run backup:staging
npm run verify-backup -- path/to/dump.sql
```

Restore only into an isolated D1 database, never overwrite production without a verified dump.

## Rollback

1. Redeploy previous Worker version (`wrangler deployments` / Cloudflare dashboard).
2. If schema migrated forward-only, restore D1 from last good backup into a new DB and re-point binding.
3. Revoke compromised agent tokens (`DELETE /admin/agents/:id`).
