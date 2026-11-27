# Deploy checklist: Kinexis Ops

Do these in order. Staging first, production only after staging passes. Anything that creates a database, a Worker, or touches Google or Cloudflare settings needs Colton's explicit OK (your standing approval rule). Commands run in this folder. Needs Node 22 or newer.

## 0. Before touching Cloudflare
1. `npm install`
2. `npm test` must say `58 passed, 0 failed`.

## 1. Staging
3. `npx wrangler login` (use the Cloudflare account that already hosts kinexisdigital.com).
4. `npx wrangler d1 create kinexis-ops-staging`. Copy the `database_id` into `wrangler.jsonc` under `env.staging`.
5. `npm run db:staging` creates the tables.
6. `npm run deploy:staging`. Note the URL it prints (the staging URL below).
7. `npm run make-owner -- staging` prints your owner token once and the command to register it. Run that command. Put the token in a password manager, never in chat, git or a document.
8. Prove the API: `KX_TOKEN=<owner token> npm run t003 -- https://STAGING-URL`. All ten lines must say PASS.
9. Load the starting data (all into staging first):
   - Facts: `KX_TOKEN=... npm run seed:facts -- https://STAGING-URL`. Revenue ($200/month total) loads **unverified** until billing reconciliation. Confirm each fact in Ops → Business facts.
   - Roles: `KX_TOKEN=... npm run seed:roles -- https://STAGING-URL` registers the 17 AI employees (tokens shown once).
   - Leads: `npm install xlsx`, then `node scripts/import-crm.mjs KINEXIS_Lead_CRM.xlsx` (preview only), read it, then add `--apply --url https://STAGING-URL --batch crm-staging-1` with `KX_TOKEN` set.
   - Board history: export the Google Doc as plain text, `npm run import:board -- board.txt` (preview), then with `--apply --url ... --activate`.
10. Prove backup and restore: `npm run backup:staging`. It must end with `BACKUP RESTORES CLEANLY`.
11. Run the real ChatGPT test in `T003_TEST_PLAN.md`.

## 2. Cloudflare Access (protects the owner login)
12. Cloudflare dashboard, Zero Trust, Access, Applications, Add an application, Self-hosted.
13. Application domain: your Worker's host. Path: `app`. (Only the dashboard page is behind Access, so agents still reach the API with their own tokens.)
14. Policy: Allow, your email only. Require MFA through your identity provider or one-time PIN plus a second factor. Session 24 hours or less.
15. Copy the **team domain** (looks like `yourteam.cloudflareaccess.com`) and the application's **Audience (AUD) tag**. Put them in `wrangler.jsonc` as `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` for staging. Redeploy staging.
16. Check it works:
    - Open `https://STAGING-URL/app` in a private window. You must get the Access login, then the dashboard.
    - `curl -H "Authorization: Bearer <owner token>" https://STAGING-URL/me` must now return 403 "Owner access requires Cloudflare Access sign-in". Agent tokens still work.
    - If the dashboard says it is signed out after the Access login, tell me. Access cookie behavior is the one thing I could only test with synthetic logins.

## 3. Production (needs Colton's OK)
17. `npx wrangler d1 create kinexis-ops`, put the id under the top-level `d1_databases`, then `npm run db:remote`.
18. `npm run deploy:worker`. This is the only production deploy command.
19. `npm run make-owner` for the production owner token, run the command it prints.
20. Repeat steps 9 (production data), 10 (`npm run backup`), 13 to 16 for the production URL.
21. Optional custom hostname `ops.kinexisdigital.com`: add it as a custom domain on the Worker, keep it out of search indexing (the dashboard sends no-store and the API returns JSON only).

## 4. Search Console feed (optional, needs Colton's OK)
22. Google Cloud console: create a project, enable the Search Console API, create a service account, download its JSON key.
23. Search Console, Settings, Users and permissions: add the service account's email as a **Restricted** (read-only) user on `sc-domain:kinexisdigital.com`.
24. `npx wrangler secret put GSC_SA_EMAIL` (the account email), `npx wrangler secret put GSC_SA_KEY` (the `private_key` value from the JSON). Redeploy.
25. The sync runs daily at 12:00 UTC (7:00 AM Bogota) and stores finalized 28-day and 7-day numbers. Check the Ops tab the next day. This code was tested against a mocked Google, not the real one.

## 5. Connect the agents
26. Dashboard, Agents tab, Add an agent (one per role). Copy each token into that agent's secret settings.
27. Paste the one line from the Agents tab into each agent's instructions.
28. ChatGPT: add an Action from `openapi.yaml` (set the server URL), Bearer auth with that agent's token. Grok: store the token as a secret.

## 6. Routine
- Weekly and before every release: `npm run backup`. Keep a copy outside your computer.
- Rollback of a bad release: `npx wrangler rollback` (restores the previous Worker version; the database is separate).
- Revoke a compromised agent in the Agents tab. Its token stops working immediately.

## Expected cost
Workers, D1, Cron Triggers and Access are all expected to stay inside Cloudflare's free tiers at this size (a few thousand requests a day, a few thousand database rows). Plan on $0 a month, worst case the $5 Workers paid plan. Check current limits at cloudflare.com/plans before relying on this. No AI API usage is bought: agents run on your existing subscriptions.
