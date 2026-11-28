# Repository map

| Path | Purpose |
|------|---------|
| `src/app.js` | Ops API (Workers) — tasks, sync, consensus, Relay workpacks, modes |
| `src/mcp.js` | Streamable HTTP MCP gateway (`/mcp`) for Grok/Claude connectors |
| `src/ui.html` | Owner dashboard (incl. Relay tab) |
| `src/roles.js` | 17 logical employees |
| `employees/` | Per-employee configs (`INDEX.json`, `*.md`, `*.json`) |
| `chatgpt/` | **Existing ChatGPT Project** integration — roster, addenda, OpenAPI (optional) |
| `chatgpt/ROSTER.md` | Project name → `employee_id` map |
| `chatgpt/*/ADDENDUM.md` | Append-only Project instruction blocks |
| `grok-bot/` | Grok Bot MCP/skill/routine install |
| `claude/` | Claude Free install (MCP or Relay) |
| `cursor/` | Cursor engineering seat notes |
| `openapi.yaml` / `chatgpt/openapi-staging.yaml` | API / optional GPT Actions schema |
| `scripts/prepare-employee-t003.mjs` | Create staging T-003 task |
| `scripts/verify-employee-t003.mjs` | Verify Board + audit; record `t003.*` |
| `T003_TEST_PLAN.md` | Live connectivity test plan |
| `docs/` | Process + ops docs (this playbook set) |
| `wrangler.jsonc` | Staging/production Worker config |
| `.local/` | **Gitignored** tokens — never commit |

## Staging
- API/MCP: `https://ops-staging.kinexisdigital.com`
- Dashboard (Access): `https://ops-staging.kinexisdigital.com/app`
