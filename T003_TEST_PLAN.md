# T-003: platform connectivity (live) — $0 subscriptions only

Goal: prove each employee can use Ops from its **existing** AI product.  
Staging only. Never paste owner/`*` tokens into agent instructions.  
**No paid APIs. Additional monthly budget: $0.00.**

**BASE** = `https://ops-staging.kinexisdigital.com`  
Dashboard = `https://ops-staging.kinexisdigital.com/app`  
Auth = `Authorization: Bearer <employee token>`

## Classes (record exactly one)

| Value | Meaning |
|-------|---------|
| `scheduled_autonomous` | Unattended schedule wrote update (Mode A) |
| `interactive_direct` | Model called `/sync` while watched (Mode B trigger) |
| `semi_autonomous` | Owner triggered prepared assignment |
| `batched_relay` / `manual_relay` | Workpack / packet paste only (Mode C) |
| `unavailable` / `disabled` | Cannot connect / off |
| ~~`orchestrated_api`~~ | **Not authorized** — do not use |

Also tag evidence quality: **Verified autonomous** · **Verified direct, manually triggered** · **Semi-autonomous** · **Manual relay only** · **Unsupported** · **Unverified**.

API `npm run t003` / `scripts/t003-staging.mjs` ≠ live platform pass.

---

## Order of live tests

1. **Grok Bot** — interactive MCP (**done** `interactive_direct:2026-11-28`)  
2. **Cursor** — workspace (**done** `interactive_direct:2026-11-28`)  
3. **ChatGPT Plus existing Projects** — append `chatgpt/<id>/ADDENDUM.md`, then Relay T-003 → expect **`batched_relay`** (default; no Custom GPT unless owner approves)  
4. **Claude Free** — MCP if available, else Relay → `interactive_direct` or `batched_relay`  
5. Remaining ChatGPT Projects after SEO pilot pattern  

Do not mark connected on token plumbing alone. Production remains blocked until mandatory gates pass.

---

## A. API plumbing (automated)

```bash
node scripts/t003-staging.mjs
```

Must PASS. Does not classify employees as connected.

---

## B. Grok Bot (operations) — FIRST

1. Create `T003-GROK-<date>` owned by `grok` (or use Relay → Grok workpack).  
2. In **Grok Bot** (not only grok.com chat): attach custom MCP / connector tools that call BASE `/sync`, `/queue`, `/tasks/{id}/packet` with Grok Bearer in secrets.  
3. Test existing automation, webhook, and schedule capabilities **without purchasing anything**.  
4. Interactive run → expect Board update from `grok` → class `interactive_direct`.  
5. If schedule/webhook works unattended → `scheduled_autonomous`.  
6. If only owner-triggered Bot run → `semi_autonomous`.  
7. If MCP impossible → Mode C: copy Grok workpack from Relay tab; import bulk JSON → `batched_relay`.  

Fact: `t003.grok` = `<class>: <ISO date> — <one-line evidence>`.

---

## C. ChatGPT Plus specialists (SEO first)

**Constraint:** OpenAI — *Scheduled tasks do not support GPTs*. Never claim `scheduled_autonomous` via GPT schedule.

1. Synthetic task `T003-SEO-<date>`, owner `seo`.  
2. GPT Actions ← `openapi.yaml`, server BASE, Bearer = SEO token.  
3. Interactive sync + update + approval request (expect owner-only calls to fail).  
4. Success → `interactive_direct`. Failure → document reason; use Relay ChatGPT workpack → `batched_relay`.  
5. Existing **scheduled routines** (non-GPT): if they can still produce Drive/Docs or pasteable JSON useful to Ops, record as `semi_autonomous` or document **Unsupported** for Actions — still valuable Mode B/C.  

Repeat for `sales`, `qa`, other OpenAI seats as capacity allows.  
No separate paid OpenAI API account.

---

## D. Claude Free (independent review)

1. Prefer Relay → Claude workpack (tasks + **pending decisions** queue).  
2. One session: multiple assessments / architecture notes; return structured JSON.  
3. Import via bulk import or Decisions assessments with relay provenance.  
4. If free-tier MCP/schedule exists and works → record class; else `batched_relay`.  
5. If required consensus review cannot run → **queue decision**; do not bypass.  

No Claude Pro / Anthropic API.

---

## E. Cursor

1. From this repo: `POST /sync` as `cursor` + synthetic task update.  
2. `t003.cursor=interactive_direct: workspace <date>`.

---

## F. Workpack smoke (Mode C) — owner or Cursor

1. Dashboard Relay → Load workpack for each platform → Copy paste text.  
2. Confirm `GET /admin/zero-cost` shows `additional_monthly_cost_usd: 0`.  
3. Import a synthetic batched update; confirm `relayed_by=batched-relay` on event.

---

## Recording

Update `docs/CONNECTIVITY_AUDIT.md` live status table and facts `t003.*` only with evidence.  
Never mark `scheduled_autonomous` without an unattended write observed in audit/Board.
