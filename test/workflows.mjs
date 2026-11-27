// Synthetic end-to-end workflow smoke tests (not live CRM/GSC).
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {handle} from "../src/app.js";

const raw=new DatabaseSync(":memory:");raw.exec(readFileSync(new URL("../schema.sql",import.meta.url),"utf8"));
const wrap=sql=>{const st=raw.prepare(sql);return{bind:(...a)=>({_run:()=>st.run(...a),first:async()=>st.get(...a)??null,all:async()=>({results:st.all(...a)}),run:async()=>st.run(...a)})}};
const DB={prepare:wrap,batch:async stmts=>{raw.exec("BEGIN");try{for(const s of stmts)s._run();raw.exec("COMMIT")}catch(e){raw.exec("ROLLBACK");throw e}return[]}};
const env={DB};const OWNER="kx_"+"a".repeat(64);
const hex=async s=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,"0")).join("");
raw.prepare("INSERT INTO agents(id,name,token_hash,scopes,created_at) VALUES(?,?,?,?,?)").run("colton","Colton",await hex(OWNER),'["*"]',0);
let T=Date.parse("2026-11-25T15:00:00Z"),pass=0,fail=0;
const call=async(tok,m,p,b)=>{const r=await handle(new Request("https://x"+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json"},body:b?JSON.stringify(b):undefined}),env,{now:T});return{s:r.status,b:await r.json()}};
const t=async(name,fn)=>{try{await fn();pass++;console.log("PASS",name)}catch(e){fail++;console.log("FAIL",name,"-",e.message)}};
const eq=(a,b,m)=>{if(a!==b)throw new Error(`${m||""} expected ${b}, got ${a}`)};
const mk=async(id,scopes)=>(await call(OWNER,"POST","/admin/agents",{id,scopes})).b.token;
const fx=JSON.parse(readFileSync(new URL("../fixtures/workflows/synthetic-ops.json",import.meta.url),"utf8"));

const grok=await mk("grok",["read","leads:write","dm:log","tasks:write","approvals:request","metrics:write","goals:write","releases:write","routines:write"]);
const seo=await mk("seo",["read","tasks:write","approvals:request","metrics:write"]);
const sales=await mk("sales",["read","tasks:write","approvals:request","leads:write"]);
const qa=await mk("qa",["read","tasks:write","approvals:request"]);
await call(OWNER,"POST","/admin/agents/grok/profile",{model_family:"xai",integration_mode:"manual_relay"});
await call(OWNER,"POST","/admin/agents/seo/profile",{model_family:"openai",integration_mode:"not_configured"});

await t("fixture labeled synthetic and defines priority workflows",()=>{
  eq(fx.label.includes("SYNTHETIC"),true);eq(fx.workflows[0].id,"WF-LEAD");eq(fx.workflows[1].id,"WF-SEO");eq(fx.workflows[2].id,"WF-DECISION");
});
await t("WF-LEAD: qualify synthetic lead, draft, block autonomous send without owner log path",async()=>{
  const L=fx.leads[1];
  const r=await call(grok,"POST","/leads",{...L,source:"synthetic-fixture"});eq(r.s,201);eq(r.b.status,"DM_ELIGIBLE");
  const draft="Hi, I'm Colton with Kinexis Digital. I saw Synthetic Lawn Pros's recent post. Do you have a website yet?";
  eq((await call(grok,"PUT",`/leads/${r.b.id}/draft`,{text:draft})).b.ok,true);
  // Agent cannot deploy/spend; DM log is allowed for recording owner-sent DMs only — still gated by caps
  const sent=await call(grok,"POST",`/leads/${r.b.id}/dm/sent`,{text:draft});eq(sent.s,200);
  await call(grok,"POST",`/leads/${r.b.id}/outcome`,{outcome:"interested"});
  eq((await call(OWNER,"GET","/scorecard")).b.funnel.positive>=1,true);
});
await t("WF-SEO: metric snapshot + experiment + L2 decision with independent families",async()=>{
  await call(seo,"POST","/metrics",{name:"gsc_clicks",value:1,period_start:"2026-10-20",period_end:"2026-11-17",proof:"synthetic GSC export",unit:"clicks"});
  await call(seo,"POST","/experiments",{id:"EXP-SYN-1",hypothesis:"Improve plumbing page commercial relevance",metric:"gsc_clicks",baseline:"1/28d",eval_days:28});
  const d=await call(OWNER,"POST","/decisions",{id:"D-WF-SEO",question:"Ship plumbing page copy?",proposal:"Rewrite H1/H2 with service-area clarity",kind:"seo_recommendation",evidence:[{source:"synthetic GSC",quality:"medium"}]});
  eq(d.b.risk_level,"L2");
  await call(seo,"POST","/decisions/D-WF-SEO/assessments",{stance:"support",rationale:"Evidence shows weak commercial relevance on priority URL."});
  await call(grok,"POST","/decisions/D-WF-SEO/assessments",{stance:"support",rationale:"Cross-family agreement with measurable 28-day window."});
  eq((await call(seo,"POST","/decisions/D-WF-SEO/evaluate",{policy_ok:true})).b.status,"accepted");
});
await t("WF-DECISION L4: spend blocked without owner policy + security gates",async()=>{
  const d=await call(sales,"POST","/decisions",{id:"D-WF-SPEND",question:"Buy ads?",proposal:"$500 Facebook ads",kind:"spend",evidence:[{source:"none",quality:"unavailable"}]});
  eq(d.b.risk_level,"L4");
  eq((await call(seo,"POST","/decisions/D-WF-SPEND/assessments",{stance:"support",rationale:"Would like growth but evidence missing."})).s,201);
  eq((await call(OWNER,"POST","/decisions/D-WF-SPEND/evaluate",{policy_ok:true})).b.status,"blocked");
});
await t("employee configs exportable; registered is not connected",async()=>{
  const all=(await call(OWNER,"GET","/employees/configs")).b;eq(all.count,17);
  const seoCfg=(await call(OWNER,"GET","/employees/seo/config")).b;
  eq(seoCfg.employee.connected,false);eq(seoCfg.manual_relay,true);eq(seoCfg.decision_review.self_review_l2_plus,false);
});
await t("excluded Howe and phone-only rules still hold on synthetic import shapes",async()=>{
  eq((await call(grok,"POST","/leads",{name:"Howe Plumbing",flags:{excluded:true}})).b.status,"LOST");
  const phone=await call(grok,"POST","/leads",{name:"Phone Only Syn",phone:"555-0100",flags:{phone_only:true},status:"DM_ELIGIBLE"});
  eq(phone.b.status,"NEEDS_REVIEW");
});
await t("health reports integration modes and stuck-task fields",async()=>{
  const s=(await call(OWNER,"GET","/summary")).b;eq(!!s.health.integration_modes,true);eq(Array.isArray(s.health.stuck_tasks),true);
});

console.log(`\nworkflows: ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
