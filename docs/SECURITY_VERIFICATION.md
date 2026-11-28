# Staging security verification

Date: 2026-11-27  
HEAD at verify: post-Access wire-up + `/sync` D1 compound-SELECT fix  
Hosts:

| Host | Role |
|------|------|
| `https://ops-staging.kinexisdigital.com` | Primary (Access-gated) |
| `https://kinexis-ops-api-staging.coltonwehr.workers.dev` | **Disabled** (404) |

## Access configuration

| Item | Value |
|------|--------|
| Team domain | `kinexis.cloudflareaccess.com` |
| Application | KinexIS Ops Staging |
| Audience (AUD) | `199fdee3946335a2f3f09593c21ab7ce03d354bcf0ef89dde9a8d9c418f94e56` |
| Destinations | **`/app` only** (so agent Bearer API is not blocked by Access) |
| Policies | Allow Colton emails; non-identity service token for CLI |
| Staging Worker vars | `ACCESS_TEAM_DOMAIN` + `ACCESS_AUD` set |
| Root `/` | Worker redirects to `/app` (Access then applies) |

## Checks

| Check | Result |
|-------|--------|
| Unauthenticated `/app` | **302** → Access login |
| Unauthenticated `/` | **302** → `/app` (then Access) |
| Unauthenticated `/me` `/sync` | **401** (API open at edge; app auth required) |
| Employee Bearer on `/me` `/sync` (no Access headers) | **200** |
| workers.dev alternate UI/API | **404** (subdomain disabled; `workers_dev: false`) |
| Owner Bearer alone without Access JWT | **403** on owner `*` routes (ACCESS_AUD) |
| Bogus Bearer | **401** |
| Employee tokens authenticate | **200** `/me` (scoped) |
| Employee cannot `GET /admin/agents` | **403** |
| Employee cannot `POST /approvals/*/decide` | **403** |
| Employee cannot `POST /halt/resume` | **403** |
| Employee cannot create `*` agent | **403** |
| Revoked token rejected | **401** (T-003) |
| Backup restore (isolated `:memory:`) | **PASS** |
| Secrets in chat/git | Owner/employee/Access secrets kept in `.local/` only |

## Machine-to-machine

- Edge: Cloudflare Access service token (`CF-Access-Client-Id` / `CF-Access-Client-Secret`) stored in `.local/access-service-token.json`.
- App: per-employee Bearer tokens in `.local/employee-tokens.json`.
- Protecting the dashboard must not use an unprotected workers.dev UI — closed.
- ChatGPT/Grok/Claude still need real platform T-003 with Access headers or manual relay.

## Residual risks / blockers

1. **Live platform T-003** not yet run from ChatGPT/Grok/Claude scheduled jobs.
2. **Google Doc board archive** not fully imported (`agent_board_archive_PARTIAL.md` empty; full Doc export still needed).
3. Production Access / custom host **not** configured; production deploy remains blocked.
