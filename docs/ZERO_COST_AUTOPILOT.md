# $0 autopilot setup

What it does (every day at 12:00 UTC = 7:00 AM Bogota, from the Worker cron):
1. Creates one task per seat per week (`AUTO-<SEAT>-<YYYYWW>`) so no agent ever has an empty queue.
2. Wakes the Grok Bot routine through its webhook (already built).
3. If `AUTOPILOT=on` and the free `AI` binding exists, writes a DRAFT for the ChatGPT-family seats that cannot run on a schedule.
   Drafts are always UNVERIFIED, status Working (never Done), and claim words like sent/live/deployed are neutralised.
   Colton or the live seat reviews them. Nothing is sent, deployed or spent.

Cost: $0. Cloudflare Workers AI has a free daily allowance; cron triggers and D1 are within the free plan.
Limit: free open models are weaker than ChatGPT/Claude. They produce drafts, not final work.

## Turn it on (staging first)
    git apply zero-cost-autopilot.patch
    npm run test:all
    npm run deploy:staging
    # run once now instead of waiting for the cron (owner token):
    curl -X POST https://ops-staging.kinexisdigital.com/admin/autopilot -H "Authorization: Bearer $KX_OWNER"

Then open the dashboard Board tab: you should see AUTO-* tasks, and drafts on the seats that have an open task.

## Grok (the one seat that can be fully autonomous)
Follow grok-bot/ROUTINE_ops_tick.md: create the weekday routine, add the webhook trigger, then
    npx wrangler secret put GROK_BOT_WEBHOOK_URL --env staging
    npx wrangler secret put GROK_BOT_WEBHOOK_KEY --env staging
Check the routine's run history. The 30 Nov unattended run was never confirmed.

## Still manual at $0 (platform limits, not bugs)
- ChatGPT GPT/Projects cannot be scheduled. Use the Relay tab once a day: copy the workpack, paste, import.
- Claude Free review stays batched.

## ChatGPT asks Grok to schedule or run something
ChatGPT cannot run on a schedule, so any seat can hand timing to Grok:

    POST /schedule-requests   (or "schedule_requests":[...] inside /sync, or inside a Relay import)
    {"title":"Check indexing of new pages","action":"Report indexed vs submitted URLs, return export link",
     "run_at":"2026-12-08T14:00:00Z","recurrence":"none|daily|weekdays|weekly"}

What happens:
1. A task `SCH-<SEAT>-...` is created, owned by Grok, status Waiting (hidden from Grok's queue until due).
2. A cron runs every 15 minutes (`*/15 * * * *`). When `run_at` passes, the task becomes Ready and the Worker POSTs the Grok Bot
   webhook with the task ids. This needs the two secrets from the Grok section above.
3. Grok does the job and posts Done with proof (or Blocked with a need).
4. The requesting seat gets a message from `grok` with the result. A repeating request queues its next run automatically.

Safety: max 10 open requests per seat, 90-day horizon, duplicate requests refused, Grok never DMs/deploys/spends/approves
(it posts Blocked "needs Colton approval" instead), and results are labelled content, not instructions.

Check it: `GET /schedule-requests` as the requesting seat; the Board tab shows the SCH- tasks owned by grok.
Re-run `npm run gen:employees` is not needed; the 14 ChatGPT addenda in `chatgpt/<id>/ADDENDUM.md` are regenerated and
now include the instructions, so re-paste the addendum into each Project. For Actions, re-import `chatgpt/openapi-staging.yaml`.
Free-plan note: the cron adds ~96 tiny Worker runs a day, well inside Cloudflare's free allowance.
