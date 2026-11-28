# Coding playbook — Kinexis Command Center

## Mission
Coordinate the existing 17-employee workforce on staging Workers+D1 at **$0 additional monthly cost**. Do not replace ChatGPT Projects, Grok Bot, Claude Free, or Cursor with duplicates.

## Non-negotiables
- No paid OpenAI / Anthropic / xAI APIs without explicit owner authorization.
- No production deploy without owner OK after verification gates.
- Secrets never in git, chat, or Project instructions (tokens stay in `.local/` / connector secrets).
- One Command Center `employee_id` per role.
- ChatGPT: **append-only addenda** to existing Projects; no Custom GPT unless owner approves.
- Consensus rules stay enforced; queue if a required review is unavailable — never bypass.

## Change process
1. Read `docs/REPO-MAP.md` for where things live.
2. Prefer smallest change that unblocks connectivity / correctness.
3. Update `docs/CURRENT-TASK.md` when finishing a session.
4. Log failures in `docs/FAILURE-LOG.md`, lessons in `docs/LESSONS-LOG.md`, estimates in `docs/ESTIMATE-LOG.md`.
5. Run `npm test` (and targeted scripts) before claiming staging readiness.
6. Staging deploy only when MCP/API changes need to be live for owner T-003.

## Integration modes (accepted values)
See `docs/INTEGRATION_MODES.md`. ChatGPT Project Relay uses **`batched_relay`**. `manual_relay` remains valid (single-packet). Do not invent modes outside the allowlist in `src/app.js`.

## Verification
Token plumbing ≠ connected. Live T-003 requires Board event from that employee (prefer `relayed_by` provenance matching the path) + audit evidence when available.
