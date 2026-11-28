# Staging setup (no secrets in chat or git)

Do these steps in your own terminal / Cloudflare dashboard. Never paste API tokens into Cursor chat.

## Name reconciliation

| Role | Use this name (matches wrangler) |
|------|----------------------------------|
| Staging Worker | `kinexis-ops-api-staging` |
| Staging D1 | `kinexis-ops-staging` |
| Production Worker | `kinexis-ops-api` |
| Production D1 | `kinexis-ops` |
| Staging hostname (custom) | `ops-staging.kinexisdigital.com` |
| Production hostname (custom) | `ops.kinexisdigital.com` |

Do not create a second Worker named `kinexis-ops-staging` — that name is reserved for the **database**.

## 1. Create D1 databases

```bash
npx wrangler login
npx wrangler d1 create kinexis-ops-staging
# production DB only when you are ready to prepare prod (not required for staging cutover):
# npx wrangler d1 create kinexis-ops
```

Copy each `database_id` into [`wrangler.jsonc`](../wrangler.jsonc):
- staging → `env.staging.d1_databases[0].database_id`
- production → top-level `d1_databases[0].database_id`

## 2. Apply schema

```bash
npm run db:staging
# production only after owner approval:
# npx wrangler d1 execute kinexis-ops --remote --file=schema.sql
```

## 3. Cloudflare Access

1. Zero Trust → Access → Applications → Add self-hosted app.
2. Protect the Worker hostname paths `/` and `/app` (UI) and optionally the whole host for owner tokens.
3. Copy **Team domain** and application **AUD** into `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD` in `wrangler.jsonc` vars (staging and production separately).
4. Empty Access vars = enforcement off (local/dev only).

## 4. Deploy staging (not production)

```bash
npm run deploy:staging
npm run make-owner   # follow script; store token in a password manager
KX_TOKEN=… npm run seed:facts -- https://STAGING-URL
KX_TOKEN=… npm run seed:roles -- https://STAGING-URL
npm run backup:staging
```

## 5. Optional GSC (read-only)

Set Worker secrets (wrangler secret, never commit):

- `GSC_SA_EMAIL`
- `GSC_SA_KEY` (JSON private key, escaped newlines)

`GSC_SITE` may stay in vars as `sc-domain:kinexisdigital.com`.

## 6. Validate before production

- [ ] `npm run test:all` green locally
- [ ] Staging Access blocks owner token without browser login
- [ ] Backup restore verified (`npm run verify-backup`)
- [ ] CRM dry-run preview reviewed
- [ ] T-003 run per agent; modes set per `docs/INTEGRATION_MODES.md` (`batched_relay` for ChatGPT Projects; `interactive_direct` when MCP/workspace proven)
- [ ] Explicit owner approval for production deploy
