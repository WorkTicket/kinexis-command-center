# Grok Bot investigation — existing subscription only

Date: 2026-11-27  
Constraint: **$0** additional spend. Do **not** use paid `api.x.ai`.  
Status: **Vendor capabilities documented; our Bot not yet live-tested.**

## Important distinction

| Surface | What it is | Ops relevance |
|---------|------------|---------------|
| **Grok chat** (grok.com) | Conversational Grok + optional Connectors | Interactive; custom MCP possible |
| **Grok Automations** | Scheduled / webhook automations on Grok product | Possible Mode A; webhook uses Standard Webhooks HMAC |
| **Grok Bot** | Separate Bot product: skills, routines, cloud runs | **Primary target** — routines schedule + webhook Bearer trigger |

Do not assume chat limitations apply to Grok Bot. Inspect the owner’s actual Bot.

## Verified from vendor docs (not our live Bot)

Sources:
- [Skills and routines (Grok Bot)](https://docs.x.ai/grok-bot/skills-routines-and-automations) (fetched 2026-11-27)
- [Connectors / custom MCP](https://docs.x.ai/grok/connectors)
- [Automation webhooks](https://docs.x.ai/grok/automations/webhooks)

### Grok Bot routines (subscription)

- Skills = reusable instructions; routines = when to run (schedule or event).
- Routines run **in the cloud** (laptop closed).
- Triggers: schedule, Slack, GitHub/Linear/Sentry/PagerDuty, email to Bot, **webhook**.
- Webhook (Bot): POST to Bot-provided URL with `Authorization: Bearer <key>`; **200** = run accepted (async). Secret shown once on routine.
- Test runs perform real work; usage counts against weekly Bot usage — stay within existing plan.
- Limits: ≤50 routines/Bot; schedules ≥5 minutes apart; hourly rate limits apply.
- Design for trust: draft/recommend first; approval for send/spend/deploy — aligns with Ops.

### Custom MCP connectors (Grok)

- Custom MCP URL at grok.com/connectors → Grok discovers tools.
- MCP server must be **publicly reachable** (Cloudflare Tunnel / Workers OK; no new paid product required if within existing CF allowance).
- Can wrap Ops: `POST /sync`, `GET /queue`, `GET /tasks/:id/packet` with employee Bearer stored in connector auth — **never in prompts**.

### Grok Automations webhooks (related, different signing)

- Standard Webhooks HMAC (`webhook-id`, `webhook-timestamp`, `webhook-signature`) → **202 Accepted**.
- Distinct from Grok Bot routine Bearer webhook. Prefer **Bot** path for ops coordinator.

## Mode mapping under $0

| Capability | Mode | Class if proven |
|------------|------|-----------------|
| Bot routine schedule + MCP tools → Ops | A | `scheduled_autonomous` |
| Owner Test / chat + MCP → Ops | B | `interactive_direct` / `semi_autonomous` |
| Worker cron POSTs Bot webhook; Bot uses MCP | A (trigger from CF) | `scheduled_autonomous` if unattended end-to-end |
| No MCP; Relay Grok workpack | C | `batched_relay` |

## What Cursor can build without spend

1. **Ops already:** `GET /admin/workpacks/grok`, bulk import, `$0` status (Mode C ready now).
2. **Thin public MCP proxy on existing Workers** (optional next code): Streamable HTTP MCP exposing `sync`, `queue`, `packet` → BASE with `GROK_TOKEN` Wrangler secret (employee `grok` token, not owner `*`). Remains within Cloudflare free/existing allowance — **no model API**.
3. **Worker → Bot webhook tick** (after owner creates routine webhook): cron POSTs signed/Bearer trigger with summary payload — still $0 if CF cron allowed.

## Owner steps for live T-003 (Grok first)

1. Open the **ops Grok Bot** (not only chat).
2. Confirm Connect apps / MCP: add custom connector to MCP proxy URL **or** temporary tunnel once proxy exists.
3. Store `grok` Bearer in connector secrets.
4. Create skill: “Kinexis Ops sync” — call sync, do_next, post UNVERIFIED updates only; never DM/spend/deploy.
5. Create routine: e.g. weekdays 8:00 America/Bogota — run skill; or webhook for CF tick.
6. Create task `T003-GROK-<date>` in staging; Test routine once.
7. Confirm Board shows update from `grok` → record `t003.grok` with exact class.
8. If MCP unavailable today → use Relay → Grok workpack (Mode C) and record `batched_relay`.

## Live status

| Check | Result |
|-------|--------|
| Vendor Bot routines + webhook | Documented |
| Vendor custom MCP | Documented |
| Staging MCP gateway `/mcp` | **Verified** |
| Plumbing + **Grok Bot UI** T-003 | **PASS** — `interactive_direct:2026-11-28` |
| Our Bot MCP installed | **Verified** (Kinexis Ops, 6 tools) |
| Interactive Bot → Ops `/sync` | **Verified** (audit id 342 + Board UI event) |
| Weekday routine unattended | **Armed** (first run Mon 30 Nov Bogotá) — not yet proven |
| CF webhook secrets | Skipped (optional) |
| Paid xAI API | **Not authorized** |
