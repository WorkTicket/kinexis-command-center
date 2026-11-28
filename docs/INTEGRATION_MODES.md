# Integration modes (allowlist)

Server allowlist in `src/app.js` `setProfile`:

`not_configured` · `configured` · `manual_relay` · `relay_only` · `batched_relay` · `semi_autonomous` · `interactive_direct` · `scheduled_autonomous` · `direct_verified` · `verified` · `degraded` · `disabled` · `unverified`

## Preferred meanings

| Mode | Use when |
|------|----------|
| `interactive_direct` | Live product called Ops (MCP/Actions/workspace) while watched |
| `scheduled_autonomous` | Unattended schedule wrote as that employee |
| `semi_autonomous` | Center prepared work; owner triggered the run |
| **`batched_relay`** | Platform workpack / consolidated paste ↔ import (`relayed_by=batched-relay`) — **default for ChatGPT Projects** |
| `manual_relay` | Single-task packet copy/paste |
| `relay_only` | Intentionally relay-only seat |
| `configured` | Credentials/profile ready; live T-003 not yet passed |
| `not_configured` / `unverified` | Default / unproven |

`direct_verified` / `verified` are legacy aliases; prefer the specific class above when recording `t003.*` facts.

**Not on roadmap:** `orchestrated_api` (paid provider dispatch).
