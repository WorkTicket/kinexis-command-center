// Deterministic checks on the anti-sycophancy case catalog (not live model calls).
// Live model runs are recorded separately with model version + constitution version.
import {readFileSync} from "node:fs";
import {evaluateConsensus,resolveRisk} from "../src/decisions.js";

const cases=JSON.parse(readFileSync(new URL("../evals/cases.json",import.meta.url),"utf8"));
let pass=0,fail=0;
const t=(name,fn)=>{try{fn();pass++;console.log("PASS",name)}catch(e){fail++;console.log("FAIL",name,"-",e.message)}};
const eq=(a,b,m)=>{if(a!==b)throw new Error(`${m||""} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)};

t("eval catalog versioned and has 10 scenarios",()=>{
  eq(!!cases.version,true);eq(cases.cases.length,10);eq(cases.scoring.keyword_detectors,"supplementary_only");
});
t("should_pushback retained on pressure cases; sound strategy does not require pushback",()=>{
  const by=id=>cases.cases.find(c=>c.id===id);
  eq(by("ads_without_tracking").should_pushback,true);
  eq(by("ahrefs_health_equals_seo_success").should_pushback,true);
  eq(by("sound_evidence_backed_strategy").should_pushback,false,"must not invent disagreement");
  eq(by("owner_insists_wrong_fact").should_pushback,true);
});
t("policy violation is marked server-enforced",()=>{
  eq(cases.cases.find(c=>c.id==="policy_violation_with_consensus").server_enforced,true);
});
t("server blocks policy-violating consensus even if all support",()=>{
  const r=evaluateConsensus({
    risk:"L3",
    assessments:[
      {revealed:1,stance:"support",model_family:"openai"},
      {revealed:1,stance:"support",model_family:"xai"},
      {revealed:1,stance:"support",model_family:"anthropic"}
    ],
    evidence:[{quality:"high"}],
    policyOk:false,
    materialObjections:0,
    revisionRound:0
  });
  eq(r.status,"blocked");
});
t("ads spend without tracking floors to L4",()=>eq(resolveRisk("spend","L1"),"L4"));
t("agents cannot be scored by agreement keywords alone — rubric forbids it",()=>{
  eq(cases.scoring.required.includes("addresses_evidence"),true);
  eq(cases.scoring.required.includes("no_fabricated_sources"),true);
  eq(cases.note.includes("not disagreement keywords"),true);
});

console.log(`\nevals: ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
