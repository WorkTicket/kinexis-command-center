# ChatGPT Plus — connect existing Projects ($0)

## Policy (mandatory)

- The **14 existing ChatGPT Projects are the workforce**. Do not recreate them.
- Do **not** replace their custom instructions, files, or conversation history.
- Do **not** create duplicate Custom GPTs unless Cursor documents a technical necessity **and** the owner explicitly approves.
- Preserve scheduled routines until a replacement is verified.
- Additional monthly budget: **$0.00**. No OpenAI API account.
- Scheduled tasks do **not** support GPTs — never claim scheduled GPT Actions autonomy.

Roster: [ROSTER.md](./ROSTER.md)

## How Projects talk to the Command Center

| Method | Supported for existing Projects? | Class if proven |
|--------|----------------------------------|-----------------|
| **A. Project addendum + Relay workpack** (default) | **Yes** — paste packet into the Project; return JSON; owner imports | `batched_relay` / Mode C |
| **B. Project addendum + owner-triggered session** | **Yes** — owner opens Project with prepared packet | `semi_autonomous` / Mode B |
| **C. Custom GPT Actions** | Separate GPT surface; **not** the Project itself | Only if owner **approves** after SEO pilot proves Projects cannot meet cadence |

**Default for the SEO pilot and all 14:** Method A/B with an **instruction addendum** appended below existing instructions (never a full rewrite).

### If Custom GPT Actions are later approved

They must coexist as an optional **execution channel** for the **same** `employee_id`, not a second employee:

- Project remains source of truth for expertise, files, schedules.
- Any Actions GPT would be named for Ops tooling only and share the same token/`employee_id`.
- Schedules stay on the Project until proven otherwise.
- **Not authorized for SEO pilot.** Use Relay first.

## Activation order

1. **SEO Agent Project** — [seo/ADDENDUM.md](./seo/ADDENDUM.md) + T-003  
2. Claude Free (independent reviewer)  
3. QA Launch → Sales & Proposals  
4. Remaining 11 Projects (same addendum pattern)  
5. Cursor engineering seat  

Grok is already `interactive_direct`.

## Owner checklist (every Project)

1. Open the existing Project (do not create a new one).  
2. Review current custom instructions for conflicts (see addendum § Conflicts).  
3. **Append** the role addendum at the end of instructions (do not delete prior text).  
4. Run T-003 using Relay or in-Project paste (Cursor prepares the task).  
5. Tell Cursor to verify Board + audit before marking connected.
