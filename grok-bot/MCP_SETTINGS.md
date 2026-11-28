# Exact MCP / connector settings (Grok)

Enter these in **Grok → Connectors → New Connector → Custom** (or Grok Bot Connect apps equivalent).

| Setting | Value |
|---------|--------|
| **Name** | `Kinexis Ops` |
| **MCP server URL** | `https://ops-staging.kinexisdigital.com/mcp` |
| **Transport** | Streamable HTTP (JSON POST). Server does **not** offer SSE. |
| **Authentication** | API key / Bearer — paste the **`grok` employee token** only (`kx_` + 64 hex). |
| **Authorization header** | `Bearer <grok employee token>` |
| **Never use** | Owner `*` token, Access service tokens, production URLs (until authorized) |

## Token source (local machine only)

Token file (gitignored): `.local/employee-tokens.json` → key `grok`.  
Do not paste into ChatGPT, Docs, GitHub, or this repo.

## What “connected” means

After save, Grok should discover tools:

- `ops_sync`
- `ops_queue`
- `ops_packet`
- `ops_facts`
- `ops_me`
- `ops_propose_decision`

If discovery fails: check URL `/mcp`, Bearer format, and that Access is **not** blocking `/mcp` (Access is `/app` only on staging).

## Security

- MCP is public-path but useless without a valid employee Bearer.
- All tool calls become normal Ops API calls and appear in **audit** as agent `grok`.
- Additional monthly cost: **$0** (no OpenAI/Anthropic/xAI API).
