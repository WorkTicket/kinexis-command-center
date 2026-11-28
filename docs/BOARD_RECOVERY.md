# Agent Board recovery

## Why only two lines imported from “current”

`src/board-parse.js` only accepts **pipe-separated** lines whose first ID field matches `KX-…` / `T-…` / `QA-…` style tokens.  
`agent_board_current.md` is mostly prose and bullets → **2** parseable Active Update lines (`KX-FB-001`, `QA-WEEKLY-02`).

## Already archived (not activated)

| Source | Lines archived | Activated? |
|--------|----------------|------------|
| `agent_board_current.md` | 2 | No |
| `agent_board_pre_reset_full_copy.md` | 20 | No |
| `agent_board_archive_PARTIAL.md` | 0 (empty) | — |

## Owner action (required)

1. Open Google Doc: board archive link in `agent_board_current.md` (history Doc).
2. **File → Download → Plain text (.txt)** (and optionally PDF for evidence).
3. Also export any named versions / copy-paste “Open Items by Agent” into a `.txt` if versions matter.
4. Place file under `migration/.../05_agent_board/` (gitignored) as `agent_board_google_doc_FULL.txt`.
5. Preview: `node scripts/import-board.mjs path/to/export.txt`
6. Archive only: `KX_TOKEN=… node scripts/import-board.mjs path/to/export.txt --apply --url https://ops-staging.kinexisdigital.com`
7. **Do not** pass `--activate` until you review open IDs for obsolete/duplicate/done.

## Activation policy

Activate only tasks that are still relevant, have a clear owner, and are not superseded. Prefer new Command Center task IDs over resurrecting stale Google Doc noise.
