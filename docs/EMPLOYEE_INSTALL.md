# Install the 17 AI employees (staging)

Configs: `employees/*.md` + `employees/*.json`, or dashboard **Agents → Copy install / Export all**.  
API: `GET /employees/:id/config` and `GET /employees/configs`.

## Before you start

1. Staging Worker URL reachable.  
2. Owner token created (`make-owner`).  
3. `KX_TOKEN=… npm run seed:roles -- https://STAGING-URL` (tokens shown once — store in a password manager, never chat/git).  
4. Every employee starts as **`not_configured`**. ChatGPT Projects use **`batched_relay`** after Relay T-003 (see `docs/INTEGRATION_MODES.md`). Never mark connected on token plumbing alone.

## ChatGPT (14 projects)

For each id: `seo`, `coding`, `design`, `graphics`, `copywriter`, `onboarding`, `qa`, `sales`, `reporting`, `reputation`, `social`, `niche`, `compliance`, `support`:

1. Open that ChatGPT project.  
2. Paste the install line from `employees/<id>.md` (replace `{BASE}` with staging URL).  
3. Optionally import `openapi.yaml` as an Action with Bearer token for that employee.  
4. Run **T-003** ([T003_TEST_PLAN.md](../T003_TEST_PLAN.md)).  
5. Record fact `t003.<id>` = `verified:…` or `relay_only:…`.  
6. Owner/Cursor sets profile after live T-003: e.g. `batched_relay`, `interactive_direct`, or `scheduled_autonomous` (allowlist in `src/app.js`).

## Grok (`grok`)

1. Paste install line + constitution.  
2. Store token as secret.  
3. T-003 (manual + any scheduled path you use).  
4. Prefer Project **addendum + Relay** (`batched_relay`) for ChatGPT; MCP/`interactive_direct` for Grok/Claude/Cursor when proven.

## Claude (`claude`)

1. Paste install line; emphasize independent review / challenger duty (no L2+ self-review).  
2. T-003 or relay.  
3. Use for architecture and L3/L4 assessments from a **different** model family than ChatGPT reviewers.

## Cursor (`cursor`)

1. This repo is the implementation seat.  
2. Mark `integration_mode` `configured` when staging deploys and tests run from this workspace.  
3. No autonomous deploy/spend.

## Manual relay (default until proven)

Board → open task → **Copy task packet** → paste to agent → paste JSON into **Import result**.  
Relayed submissions must not pretend to be direct API votes.
