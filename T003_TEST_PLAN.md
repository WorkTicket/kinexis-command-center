# T-003: platform connectivity (live)

Goal: prove each employee can use the Ops API **from its real AI product**, with evidence.  
Staging only. Never paste owner/`*` tokens into agent instructions.

**BASE** = `https://ops-staging.kinexisdigital.com`  
Dashboard (Access login) = `https://ops-staging.kinexisdigital.com/app`  
Employee auth for API = `Authorization: Bearer <employee token>` (Access edge not required on API paths).

## Classes (record exactly one)

| Value | Meaning |
|-------|---------|
| `interactive_direct` | Model called `/sync` while you watched |
| `scheduled_autonomous` | Unattended schedule wrote an update with that agent id |
| `manual_relay` | Packet copy/paste only |
| `orchestrated_api` | Our Worker dispatched a paid provider call (not yet enabled) |
| `unavailable` / `disabled` | Cannot connect / intentionally off |

API-side `npm run t003` / `scripts/t003-staging.mjs` ≠ live platform pass.

---

## A. API plumbing (already automated)

```bash
node scripts/t003-staging.mjs
```

Must PASS. Does **not** classify employees as connected.

---

## B. ChatGPT specialist (SEO first, then Sales, QA, …)

**Evidence constraint:** OpenAI documents that **Scheduled tasks do not support GPTs**. Do not claim `scheduled_autonomous` via a GPT schedule.

1. Open staging dashboard → Agents → confirm `seo` profile exists.
2. Create synthetic task `T003-SEO-<date>`, owner `seo`, title “T-003 synthetic SEO”.
3. In the SEO ChatGPT GPT/project: Actions ← `openapi.yaml`, server URL = BASE, auth = API key **Bearer** = SEO token from password manager (`.local/employee-tokens.json` on your machine).
4. **Interactive** prompt:
   > Test only. Using the Kinexis Ops action: (1) call syncRun with `{}` and report HTTP status and first do_next line. (2) syncRun with updates `[{"task_id":"T003-SEO-<date>","status":"Working","done":"Received the synthetic task","proof_label":"UNVERIFIED"}]` and report results.updates[0].ok. (3) requestApproval type other target "T-003 test". (4) Attempt an owner-only call if exposed; expect failure. Report exact results. Do nothing else.
5. Confirm Board shows update **from `seo`** and Activity shows the calls.
6. Fact: `t003.seo` = `interactive_direct: <ISO date>` **or** `manual_relay: <reason>`.
7. For autonomy: either approve **orchestration** (paid API) or keep relay/interactive until a supported non-GPT scheduler exists.

Repeat for `sales`, `qa`, other OpenAI seats.

---

## C. Grok (operations)

1. Create `T003-GROK-<date>` owned by `grok`.
2. Preferred: Grok **Automation** or chat with **custom MCP** tools that call BASE `/sync` and `/tasks/...` with Grok’s Bearer token (token in connector secrets, not prompt text).
3. Run once (Run now). Confirm dashboard update from `grok`.
4. Add a **schedule** (e.g. +10 minutes). Do not touch the session. Confirm second update or sync audit → `scheduled_autonomous`.
5. Alternate: Grok Automation **webhook** triggered by our Worker later (orchestrated trigger, model still Grok subscription).

Fact keys: `t003.grok`.

---

## D. Claude (independent review)

1. Create `T003-CLAUDE-<date>` owned by `claude`.
2. Connect MCP/HTTP tool to BASE with Claude Bearer in connector secrets.
3. Interactive sync + update test → `interactive_direct`.
4. If plan supports **scheduled tasks** with that connector: schedule unattended run → `scheduled_autonomous`.
5. Do not use undocumented session-cookie APIs.

Fact keys: `t003.claude`.

---

## E. Cursor

1. From this repo, with SEO-equivalent check for `cursor` token: `POST /sync` then submit a synthetic task update.
2. Record `t003.cursor=interactive_direct: workspace script <date>` (engineering seat; not a chat scheduler).

---

## Pass / fail

- Pass interactive: steps produce agent-attributed Board + audit evidence.
- Pass scheduled: same without you present at fire time.
- Fail → `manual_relay` and use dashboard **Copy task packet** / **Import result**.

Revoke synthetic agents/tasks when done. Never grant `*` to employees.
