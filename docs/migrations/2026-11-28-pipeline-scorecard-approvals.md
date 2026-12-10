# Migration note — pipeline / daily scorecard / approval inbox

**Status:** prepare only. Do **not** apply to production. Staging apply needs Colton OK.

## Schema

No `ALTER TABLE` required.

- `CALL_BOOKED` is a new `leads.status` string value (validated in app code).
- Daily scorecard reuses `metrics` with `period_start = period_end = YYYY-MM-DD` and names: `gsc_clicks`, `ga4_form_leads`, `fb_reach`, `fb_followers`, `mrr`, `calls_booked`.
- Approval types `ad`, `outreach_draft`, `pricing` are validated in app code; `approvals.type` is already free text.

## Staging checklist (after exact-SHA deploy approval)

1. Deploy Worker only: `npm run deploy:worker` (or `npm run deploy:staging`) for the approved SHA.
2. No D1 `--file=schema.sql` re-run needed for this feature.
3. Smoke: Pipeline status → CALL_BOOKED; Scorecard manual `ga4_form_leads`; Approvals request `pricing` + approve/deny.
