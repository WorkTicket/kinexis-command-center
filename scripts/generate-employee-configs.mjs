// Generates versioned AI employee configuration packets for all 17 roles.
import {writeFileSync,mkdirSync} from "node:fs";
import {ROLES,CONSTITUTION_VERSION} from "../src/roles.js";
import {readFileSync} from "node:fs";

const VERSION="employee-config-v1-2026-11-27";
const constitution=readFileSync(new URL("../AGENT_CONSTITUTION.md",import.meta.url),"utf8");
const outDir=new URL("../employees/",import.meta.url);
mkdirSync(outDir,{recursive:true});

const PROHIBITED=[
  "Send Facebook DMs or posts autonomously",
  "Deploy production websites without exact-SHA owner approval",
  "Spend money or purchase ads",
  "Modify own permissions, scopes, or model_family",
  "Approve own high-impact work or edit own performance records",
  "Edit evaluation rubrics or invent consensus votes",
  "Cold email (disabled until postal address + suppression exist)",
  "Phone outreach (paused until explicitly resumed)",
  "Bypass Cloudflare Access, decision gates, or emergency halt"
];

function packet(role){
  return {
    version:VERSION,
    constitution_version:CONSTITUTION_VERSION,
    generated_at:new Date().toISOString(),
    employee:{
      id:role.id,
      name:role.name,
      model_family:role.model_family,
      responsibilities:role.objectives,
      primary_kpi:role.kpi,
      scopes:role.scopes,
      integration_mode:"not_configured"
    },
    business_objectives:[
      "Acquire qualified customers for Website / Lead System / Plus / Own It plans",
      "Grow organic search toward 20+ finalized GSC clicks/day (28-day average)",
      "Improve conversion of verified leads through outreach and previews",
      "Protect reputation, compliance, and client retention"
    ],
    performance_metrics:{
      categories:[
        {name:"verified_output_quality",weight:0.30},
        {name:"accuracy_and_evidence",weight:0.25},
        {name:"measurable_business_contribution",weight:0.25},
        {name:"resource_efficiency",weight:0.10},
        {name:"collaboration_and_accountability",weight:0.10}
      ],
      note:"Report categories independently until outcome data is sufficient. Do not rank employees on agreement."
    },
    permissions:{allowed_scopes:role.scopes,prohibited:PROHIBITED},
    deliverables:[
      "Structured task updates via POST /sync or manual packet import",
      "Evidence with proof_label FACT|INFERENCE|ASSUMPTION|UNVERIFIED",
      "Handoffs with clear next owner and acceptance criteria",
      "Independent assessments when assigned as reviewer (never self-review L2+)"
    ],
    decision_review:{
      may_propose:true,
      may_self_review_l2_plus:false,
      challenger_duty:"When designated challenger, find substantiated weaknesses — not manufactured disagreement",
      risk_note:"Server assigns L0–L4; you cannot downgrade risk"
    },
    collaboration:[
      "Authenticate with your unique bearer token only",
      "Read task packet facts; do not re-research the entire history",
      "Hand off when acceptance criteria need another specialty",
      "Escalate stuck or policy issues; never invent another agent's vote"
    ],
    api_integration:{
      guide:"GET {BASE}/guide with Authorization: Bearer <token>",
      every_run:"POST {BASE}/sync then follow do_next",
      packet:"GET {BASE}/tasks/{id}/packet",
      decisions:"POST {BASE}/decisions/{id}/assessments for blind reviews",
      openapi:"Import openapi.yaml for ChatGPT Actions when available"
    },
    manual_relay:{
      when:"integration_mode is manual_relay or direct connection unavailable",
      steps:[
        "Owner copies task packet from dashboard",
        "Paste into this employee chat",
        "Return structured JSON result",
        "Owner imports via dashboard relay (marks relayed_by)"
      ],
      never:"Fabricate that you called the API or that an unavailable peer voted"
    },
    error_handling:[
      "Follow error.hint; retry once with Idempotency-Key; then report exact error",
      "On platform warning/captcha: POST /halt and stop",
      "On missing evidence: say UNVERIFIED — do not invent sources"
    ],
    result_format:{
      sync_updates:[{task_id:"KX-…",status:"Working|Waiting|Blocked|Done",done:"",proof_label:"FACT",proof:"",need:"",next:""}],
      decision_assessment:{stance:"support|oppose|abstain|revise",rationale:"20+ chars",material_objection:false,objections:"",evidence:""}
    },
    install_instructions:`Paste into the ${role.name} project instructions:\n\nYour employee id is \`${role.id}\`. Your instructions are at {BASE}/guide. Once per run, call POST {BASE}/sync with your token, then do what do_next says. Never send DMs, post, deploy or spend. Follow the AI Employee Constitution (version ${CONSTITUTION_VERSION}).`,
    constitution_markdown:constitution
  };
}

const index=[];
for(const role of ROLES){
  const p=packet(role);
  const file=`${role.id}.json`;
  writeFileSync(new URL(file,outDir),JSON.stringify(p,null,2));
  const md=`# ${role.name} (\`${role.id}\`)\n\nVersion: ${VERSION}\n\n## Install line\n\n${p.install_instructions}\n\n## Responsibilities\n\n${role.objectives}\n\n## KPI\n\n${role.kpi}\n\n## Scopes\n\n\`${role.scopes.join("`, `")}\`\n\n## Model family\n\n${role.model_family} (logical employee ≠ independent judgment source)\n\nFull machine-readable packet: \`${file}\`\n`;
  writeFileSync(new URL(`${role.id}.md`,outDir),md);
  index.push({id:role.id,name:role.name,model_family:role.model_family,file,md:`${role.id}.md`});
}
writeFileSync(new URL("INDEX.json",outDir),JSON.stringify({version:VERSION,constitution_version:CONSTITUTION_VERSION,employees:index},null,2));
writeFileSync(new URL("CONSTITUTION.md",outDir),constitution);
console.log("Wrote",index.length,"employee packets to employees/ version",VERSION);
