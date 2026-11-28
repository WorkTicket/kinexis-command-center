import {writeFileSync,mkdirSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const roles=[
  ["seo","SEO Agent"],["qa","QA Launch Agent"],["sales","Sales & Proposals Agent"],
  ["coding","Coding Agent"],["copywriter","Copy Writer Agent"],["social","Content & Social Agent"],
  ["compliance","Compliance Agent"],["niche","Niche Market Agent"],["reputation","Reputation & Local Presence"],
  ["design","Design Agent"],["graphics","Graphic Designer"],["onboarding","Onboarding Agent"],
  ["support","Client Support Agent"],["reporting","Client Reporting Agent"]
];

for(const[id,name] of roles){
  const dir=join(root,"chatgpt",id);
  mkdirSync(dir,{recursive:true});
  const done=`Received T-003 synthetic assignment from ChatGPT ${name} Project`;
  const body=`# ${name} Project — integration addendum

**Project:** existing **${name}** ChatGPT Project  
**Command Center id:** \`${id}\`  
**Do not** replace existing instructions. **Append** the block below.  
**Do not** create a Custom GPT unless Colton explicitly approves.

See also: \`chatgpt/INSTALL.md\`, \`chatgpt/ROSTER.md\`, \`docs/INTEGRATION_MODES.md\` (mode **batched_relay**).

## Conflicts to resolve before pasting

| If existing text says… | Resolution |
|------------------------|------------|
| You may publish / deploy / send outreach yourself | Superseded — Colton executes; you prepare |
| Invent metrics or treat guesses as facts | Superseded — UNVERIFIED vs FACT rules |
| Defer to owner preference over evidence | Superseded — anti-sycophancy / consensus |
| Domain craft, playbooks, Project knowledge | **Keep** |

## Append to Project custom instructions

---

## Kinexis Command Center integration (addendum — do not remove prior instructions)

**Employee id:** \`${id}\` (${name})  
**Ops base:** \`https://ops-staging.kinexisdigital.com\`  
**Constitution:** 2026-11-27 · **Extra API budget:** $0.00  
**Integration mode when Relay T-003 passes:** \`batched_relay\`

### Precedence when instructions conflict

1. Never DM, deploy, spend, or self-approve — Command Center wins.  
2. FACT/Done require real proof; no invented evidence — Command Center wins.  
3. Independent consensus assessments; do not ask for other agents' conclusions first — Command Center wins.  
4. All other specialist craft — **existing Project instructions win**.

### How you receive work

Colton provides a task packet or Relay workpack paste for \`${id}\`. Treat packet facts and acceptance as binding for that task.

### Every assignment

1. Confirm you are \`${id}\`.  
2. Read the packet fully before extra research.  
3. Apply your existing Project expertise and files.  
4. Return one JSON object:

\`\`\`json
{
  "updates": [{
    "task_id": "TASK_ID",
    "for_agent": "${id}",
    "status": "Working",
    "done": "what you actually did",
    "proof_label": "UNVERIFIED",
    "proof": "",
    "need": "",
    "next": ""
  }]
}
\`\`\`

### Consensus

For decision packets: support, oppose, or abstain with evidence-based rationale only.

### Schedules

Keep existing scheduled routines. Deliverables can be imported via Relay; schedules are not Ops API callers.

---

## Owner T-003 (Relay)

1. Append this addendum to the existing **${name}** Project.  
2. Staging dashboard → Relay → ChatGPT → Load workpack (or Copy task packet).  
3. In the Project chat:

> You are ${id}. Using only the packet below, (1) confirm employee id ${id} (2) summarize acceptance in one line (3) return JSON updates with for_agent "${id}", status Working, done "${done}", proof_label UNVERIFIED. Do nothing else.
>
> PACKET:
> *(paste packet)*

4. Import JSON via Relay bulk import.  
5. Ask Cursor to verify Board + audit and record \`t003.${id}\`.

**Expected class:** \`batched_relay\`.
`;
  writeFileSync(join(dir,"ADDENDUM.md"),body);
}
console.log("wrote",roles.length,"addenda under chatgpt/<id>/ADDENDUM.md");
