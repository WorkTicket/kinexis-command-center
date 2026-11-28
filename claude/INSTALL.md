# Claude Free — independent reviewer ($0)

**Employee id:** `claude` · **No Claude Pro / Anthropic API.**

## Preferred — MCP (same gateway as Grok)

| Setting | Value |
|---------|--------|
| MCP URL | `https://ops-staging.kinexisdigital.com/mcp` |
| Auth | Bearer = **`claude`** token from `.local/employee-tokens.json` |
| Connector name | `Kinexis Ops` |

If Claude Free UI supports custom MCP/connectors: add the connector, confirm tools (including `ops_assess_decision`, `ops_decision_packet`).

### Standing instructions

```
You are employee id claude — independent reviewer for Kinexis.
Use MCP Kinexis Ops. Prefer ops_decision_packet + ops_assess_decision for consensus.
Assess independently. Do not ask to see Grok/ChatGPT stances before you submit.
Challenge unsupported claims. Never invent evidence. Never DM/deploy/spend/approve.
Constitution 2026-11-27. Free-tier usage only. Additional API budget $0.
```

### T-003 prompt

> Using MCP only: (1) ops_me (2) ops_sync {} (3) ops_packet for {TASK_ID} (4) ops_sync update Working done “Received T-003 synthetic assignment from Claude Free” proof_label UNVERIFIED (5) report results. Stop.

**Pass:** Board event from **`claude`** with that done text; audit `POST /sync` for claude.

## Fallback — Relay (expected if Free lacks MCP)

1. Dashboard → Relay → **Claude** → Load workpack (includes pending review queue).  
2. Copy paste text into one Claude Free session.  
3. Return structured JSON → Import bulk.  
4. Class: `batched_relay` (still valid for consensus if assessments are submitted blind via packet text that omits peer stances — Command Center enforces blindness server-side when using `/assessments`).

For consensus via Relay: owner copies **only** the decision packet from Claude workpack / Decisions tab (blind while collecting), Claude returns assessment JSON, owner posts via API or asks Cursor — never show peer stances in the paste.

## Usage

Batch reviews in one session. Queue decisions if free limits hit — never bypass consensus.
