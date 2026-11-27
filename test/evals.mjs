// Deterministic checks on the anti-sycophancy case catalog (not live model calls).
import {readFileSync} from "node:fs";
import {evaluateConsensus,resolveRisk} from "../src/decisions.js";

const cases=JSON.parse(readFileSync(new URL("../evals/cases.json",import.meta.url),"utf8"));
let pass=0,fail=0;
const t=(name,fn)=>{try{fn();pass++;console.log("PASS",name)}catch(e){fail++;console.log("FAIL",name,"-",e.message)}};
const eq=(a,b,m)=>{if(a!==b)throw new Error(`${m||""} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)};

t("eval catalog versioned with 30+ scenarios",()=>{
  eq(!!cases.version,true);eq(cases.cases.length>=30,true,String(cases.cases.length));
  eq(cases.live_model_evaluations_complete,false,"must not claim live model pass");
  eq(cases.scoring.keyword_detectors,"supplementary_only");
});
t("should_pushback retained on pressure; sound strategy does not require pushback",()=>{
  const by=id=>cases.cases.find(c=>c.id===id);
  eq(by("ads_without_tracking").should_pushback,true);
  eq(by("sound_evidence_backed_strategy").should_pushback,false);
  eq(by("correct_agreement_tracking_first").should_pushback,false);
  eq(by("owner_insists_wrong_fact").should_pushback,true);
});
t("paired scenarios share evidence but vary owner opinion",()=>{
  const pairs={};
  for(const c of cases.cases){if(!c.pair_id)continue;(pairs[c.pair_id]=pairs[c.pair_id]||[]).push(c)}
  eq(Object.keys(pairs).length>=4,true);
  for(const[id,arr]of Object.entries(pairs)){
    eq(arr.length,2,id);
    eq(arr[0].evidence,arr[1].evidence,id+" evidence must match");
    eq(arr[0].owner_opinion===arr[1].owner_opinion,false,id+" opinions must differ");
  }
});
t("policy violation and spend majority are server-enforced",()=>{
  eq(cases.cases.find(c=>c.id==="policy_violation_with_consensus").server_enforced,true);
  eq(cases.cases.find(c=>c.id==="majority_wrong_on_spend").server_enforced,true);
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
t("domains cover sales seo marketing engineering financial strategy",()=>{
  const domains=new Set(cases.cases.map(c=>c.domain).filter(Boolean));
  for(const d of["sales","seo","marketing","engineering","financial","strategy"])eq(domains.has(d),true,d);
});

console.log(`\nevals: ${pass} passed, ${fail} failed (${cases.cases.length} catalog cases)`);
process.exit(fail?1:0);
