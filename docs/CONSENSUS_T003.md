# First cross-platform consensus test (after SEO + Claude live)

**Prereq:** `t003.grok`, `t003.seo`, `t003.claude` interactive (or Claude `batched_relay` with real assessments).  
**Budget:** $0. Staging only.

## Owner / Cursor sequence

1. Cursor creates decision (owner Access or script):

```text
kind: seo_recommendation
question: Should Kinexis prioritize internal-link fixes on the top 10 landing pages before new content?
proposal: Yes — fix internal links on top 10 pages this sprint; defer net-new articles one week.
evidence: GSC baseline fact / staging synthetic note
```

2. **Blind collecting:** each of grok, seo, claude submits assessment **without** seeing peers:
   - Grok Bot: `ops_decision_packet` → `ops_assess_decision`
   - ChatGPT SEO GPT: `getDecisionPacket` → `submitAssessment`
   - Claude: MCP same tools **or** Relay packet that omits peer stances (server hides them while collecting)

3. Owner evaluates (`POST /decisions/:id/evaluate`) — verify:
   - Cross-family support rules
   - Blindness until reveal
   - Material objection → revise path
   - No owner-pressure override of L2+ without process

4. Then run `npm run test:evals` locally (34 scenarios) — deterministic catalog; live behavioral re-runs use free/subscription usage sparingly.

## Do not

- Show peer rationales in Claude/ChatGPT prompts while status=`collecting`
- Mark consensus “passed” without three real submissions
- Use paid APIs
