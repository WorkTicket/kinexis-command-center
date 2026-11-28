# Cursor — engineering seat ($0)

**Employee id:** `cursor` · Runs from this workspace (no chat MCP required).

## What Cursor already can do

- Bearer `cursor` token in `.local/employee-tokens.json`  
- `POST /sync`, tasks, releases (with approvals), tests, Wrangler  

## T-003 (Cursor agent runs this)

```bash
npm run prepare:employee -- cursor
npm run verify:employee -- cursor
```

Or the coding agent executes sync + Working update for the prepared task and records evidence via D1/Board.

**Pass class:** `interactive_direct: workspace <date>`  
Production deploys still need explicit owner approval + release gates.

## Standing rule

Never use owner `*` token for routine employee work. Never mark production live without Colton approval.
