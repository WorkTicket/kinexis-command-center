# Routine: Kinexis Ops tick

**Owning Bot:** your existing Kinexis / ops Grok Bot  
**Skill:** `Kinexis Ops sync`  
**Cost:** uses existing Grok Bot weekly usage only — no paid APIs

## Schedule (recommended first autonomous test)

Ask the Bot:

> Create a routine named “Kinexis Ops tick” that runs the skill “Kinexis Ops sync” every weekday at 8:00 AM America/Bogota. Post a short run summary in this conversation. Do not contact customers, deploy, or spend. If MCP tools fail, report the exact error.

Then open the routine → confirm **When to run** matches. Use **Test** once for interactive verification before relying on the schedule.

## Webhook (optional, for Cloudflare wake-up)

Ask the Bot:

> Add a webhook trigger to the routine “Kinexis Ops tick”.

Open the routine → **Webhook** section. Copy:

| Field | Where it goes |
|-------|----------------|
| POST to (URL) | Wrangler secret `GROK_BOT_WEBHOOK_URL` (staging Worker) |
| key / Bearer header | Wrangler secret `GROK_BOT_WEBHOOK_KEY` |

Cursor/owner sets secrets (never commit):

```bash
npx wrangler secret put GROK_BOT_WEBHOOK_URL --env staging
npx wrangler secret put GROK_BOT_WEBHOOK_KEY --env staging
```

Daily Worker cron will POST the tick. Owner can also fire `POST /admin/grok/tick` from the dashboard token. **200** from Grok = run accepted (async).

## Autonomy classes

| Setup | Class if proven |
|-------|-----------------|
| Schedule only + MCP | `scheduled_autonomous` |
| Webhook from CF cron + MCP | `scheduled_autonomous` |
| Test button / chat only | `interactive_direct` / `semi_autonomous` |
