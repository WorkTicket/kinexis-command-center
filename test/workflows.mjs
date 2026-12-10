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

await t("PROMPT5 pipeline: CALL_BOOKED status + PATCH + sales funnel",async()=>{
  const r=await call(grok,"POST","/leads",{name:"Pipeline Pilot Co",status:"NEW",source:"daily_search",phone:"555-0199"});
  eq(r.s,201);eq(r.b.status,"NEW");
  const p=await call(grok,"PATCH",`/leads/${r.b.id}`,{status:"CONTACTED",note:"first touch"});eq(p.s,200);eq(p.b.status,"CONTACTED");
  eq((await call(grok,"PATCH",`/leads/${r.b.id}`,{status:"REPLIED"})).b.status,"REPLIED");
  const booked=await call(grok,"PATCH",`/leads/${r.b.id}`,{status:"CALL_BOOKED",note:"Tue 2pm"});
  eq(booked.s,200);eq(booked.b.status,"CALL_BOOKED");
  const detail=(await call(OWNER,"GET",`/leads/${r.b.id}`)).b;
  eq(detail.status,"CALL_BOOKED");eq(detail.events.some(e=>e.type==="call_booked"),true);
  const pipe=(await call(OWNER,"GET","/pipeline")).b;
  eq(pipe.sales_funnel.CALL_BOOKED>=1,true);eq(!!pipe.timezone,true);
});

await t("PROMPT5 scorecard: daily rows + manual metric + MRR conflict flag",async()=>{
  const day="2026-11-20";
  eq((await call(seo,"POST","/metrics",{name:"ga4_form_leads",value:2,period_start:day,period_end:day,proof:"manual GA4 export"})).s,201);
  eq((await call(seo,"POST","/metrics",{name:"fb_followers",value:120,period_start:day,period_end:day,proof:"Meta insights screenshot"})).s,201);
  await call(OWNER,"POST","/facts",{key:"mrr",value:"200",source:"Colton verbal",verified:false});
  await call(OWNER,"POST","/facts",{key:"mrr",value:"400",source:"ops seed conflict",verified:false});
  const sc=(await call(OWNER,"GET","/scorecard?days=14")).b;
  eq(Array.isArray(sc.daily),true);eq(sc.daily.length,14);
  const row=sc.daily.find(d=>d.day===day);
  eq(!!row,true);eq(row.ga4_form_leads,2);eq(row.fb_followers,120);
  eq(row.labels.fb_reach,"not measured");
  eq(!!sc.outreach_funnel,true);eq(!!sc.sales_funnel,true);
  eq(!!sc.mrr_conflict,true);eq(sc.mrr_conflict.label,"UNVERIFIED");
  const fri=(await call(OWNER,"GET","/scorecard/friday")).b;
  eq(fri.format,"markdown");eq(fri.markdown.includes("not measured"),true);
});

await t("PROMPT5 approvals: ad / outreach_draft / pricing types + inbox",async()=>{
  eq((await call(sales,"POST","/approvals",{type:"nope",target:"x"})).s,400);
  const ad=await call(sales,"POST","/approvals",{type:"ad",target:"Pause plumbing lookalike; budget $0"});eq(ad.s,201);
  const draft=await call(sales,"POST","/approvals",{type:"outreach_draft",target:"Hi, I'm Colton with Kinexis Digital…"});eq(draft.s,201);
  const price=await call(sales,"POST","/approvals",{type:"pricing",target:"SEO pilot $497/mo for 90 days"});eq(price.s,201);
  const inbox=(await call(OWNER,"GET","/approvals/inbox")).b;
  eq(inbox.pending.some(a=>a.id===ad.b.id),true);
  eq(inbox.types.includes("pricing"),true);
  eq((await call(OWNER,"POST",`/approvals/${price.b.id}/decide`,{decision:"approved"})).b.status,"approved");
  eq((await call(OWNER,"POST",`/approvals/${draft.b.id}/decide`,{decision:"denied"})).b.status,"denied");
  const inbox2=(await call(OWNER,"GET","/approvals/inbox")).b;
  eq(inbox2.pending.some(a=>a.id===price.b.id),false);
  eq(inbox2.pending.some(a=>a.id===ad.b.id),true);
});

await t("PROMPT5 ingest stub is idempotent on email+day",async()=>{
  const a=await call(grok,"POST","/leads/ingest",{name:"Form Lead One",email:"formlead@example.com",source:"form"});
  eq(a.s,201);eq(a.b.deduped,undefined);
  const b=await call(grok,"POST","/leads/ingest",{name:"Form Lead One",email:"formlead@example.com",source:"form"});
  eq(b.s,200);eq(b.b.deduped,true);eq(b.b.id,a.b.id);
});

await t("PROMPT6 Done without proof rejected; Working>48h flagged",async()=>{
  await call(seo,"POST","/tasks",{id:"KX-PROOF-1",title:"Ship proof loop",owner:"seo"});
  eq((await call(seo,"POST","/tasks/KX-PROOF-1/events",{status:"Done",done:"finished"})).s,422);
  eq((await call(seo,"POST","/tasks/KX-PROOF-1/events",{status:"Working",done:"started"})).s,201);
  await call(seo,"POST","/tasks",{id:"KX-PROOF-47",title:"Still fresh Working",owner:"seo"});
  eq((await call(seo,"POST","/tasks/KX-PROOF-47/events",{status:"Working",done:"started"})).s,201);
  raw.prepare("UPDATE tasks SET updated_at=? WHERE id=?").run(T-47*36e5,"KX-PROOF-47");
  raw.prepare("UPDATE tasks SET updated_at=? WHERE id=?").run(T-49*36e5,"KX-PROOF-1");
  const sum=(await call(OWNER,"GET","/summary")).b;
  eq(sum.stale_working.some(t=>t.id==="KX-PROOF-1"),true);
  eq(sum.stale_working.some(t=>t.id==="KX-PROOF-47"),false);
  eq((await call(OWNER,"GET","/summary")).b.health.working_over_48h.some(t=>t.id==="KX-PROOF-1"),true);
  eq((await call(seo,"POST","/tasks/KX-PROOF-1/events",{status:"Done",done:"shipped",proof:"https://example.com/proof",proof_label:"FACT"})).s,201);
});

await t("PROMPT6 DM queue exposes current + next_eligible_at",async()=>{
  const q=(await call(OWNER,"GET","/dm/queue")).b;
  eq(typeof q.ready_count,"number");eq(typeof q.next_eligible_at,"number");eq(q.gap_min,40);
  eq(Array.isArray(q.remaining),true);
});

await t("PROMPT6 content calendar draft → approval → decide",async()=>{
  const c=await call(sales,"POST","/content",{title:"Plumbing reel draft",platform:"facebook",kind:"reel",body:"Before/after drain clear"});
  eq(c.s,201);
  const sub=await call(sales,"PATCH",`/content/${c.b.id}`,{status:"pending_approval"});
  eq(sub.s,200);eq(sub.b.status,"pending_approval");eq(!!sub.b.approval_id,true);
  eq((await call(OWNER,"PATCH",`/content/${c.b.id}`,{decision:"approved"})).b.status,"approved");
  eq((await call(OWNER,"GET","/content?status=approved")).b.some(x=>x.id===c.b.id),true);
});

await t("PROMPT6 connectors status is boolean-only",async()=>{
  const c=(await call(OWNER,"GET","/connectors")).b;
  eq(typeof c.gsc.configured,"boolean");eq(typeof c.stripe.configured,"boolean");
  eq(JSON.stringify(c).includes("sk_"),false);
  const sync=(await call(OWNER,"POST","/connectors/sync",{})).b;
  eq(!!sync.gsc,true);eq(!!sync.stripe,true);
});

console.log(`\nworkflows: ${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
