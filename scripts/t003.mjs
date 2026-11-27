// T-003 API-side test with a restricted synthetic agent. Run against STAGING, never production data.
// Usage: KX_TOKEN=<owner token> node scripts/t003.mjs https://YOUR-STAGING-URL
const url=process.argv[2],own=process.env.KX_TOKEN;if(!url||!own){console.error("Usage: KX_TOKEN=... node scripts/t003.mjs https://YOUR-STAGING-URL");process.exit(1)}
const call=async(tok,m,p,b,h={})=>{const r=await fetch(url+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json",...h},body:b?JSON.stringify(b):undefined});let j={};try{j=await r.json()}catch{}return{s:r.status,j,h:r.headers}};
const rows=[],t=(n,ok,d="")=>{rows.push([ok?"PASS":"FAIL",n,d]);console.log((ok?"PASS ":"FAIL ")+n+(d?"  ("+d+")":""))};
const id="t003-"+Date.now().toString(36);const mk=await call(own,"POST","/admin/agents",{id,scopes:["read","tasks:write","approvals:request"]});
if(mk.s!==201){console.error("Could not create the synthetic agent: "+JSON.stringify(mk.j));process.exit(1)}const tok=mk.j.token,task=("T003-"+Date.now().toString(36)).toUpperCase();
await call(own,"POST","/tasks",{id:task,title:"T-003 synthetic task (safe to delete)",owner:id,spec:{action:"Report that you received this task"}});
let r=await call(tok,"GET","/me");t("Authenticates with a restricted token",r.s===200&&r.j.id===id);
r=await call(tok,"POST","/sync",{});t("Retrieves its queue in one call",r.s===200&&r.j.mine?.some(x=>x.id===task)&&Array.isArray(r.j.do_next));const rev=r.j.rev;
r=await call(tok,"POST","/sync",{since:rev});t("Gets 'no changes' when nothing changed",r.j.changed===false,JSON.stringify(r.j));
const body={updates:[{task_id:task,status:"Working",done:"Received the synthetic task",proof_label:"UNVERIFIED"}]},key="t003-"+Date.now();
r=await call(tok,"POST","/sync",body,{"idempotency-key":key});t("Submits a structured update",r.s===200&&r.j.results?.updates?.[0]?.ok===true);
const r2=await call(tok,"POST","/sync",body,{"idempotency-key":key});t("Repeating the same submission does not duplicate",r2.h.get("idempotent-replay")==="true");
r=await call(tok,"POST","/approvals/x/decide",{decision:"approved"});t("Cannot approve anything",r.s===403);
r=await call(tok,"POST","/admin/agents",{id:"nope",scopes:["*"],confirm_owner:true});t("Cannot create agents or grant itself access",r.s===403);
r=await call(tok,"POST","/halt",{reason:"x"});t("Cannot halt or log DMs without that scope",r.s===403);
r=await call(tok,"POST","/tasks/"+task+"/events",{status:"Done",done:"deployed it",proof_label:"ASSUMPTION"});t("Cannot make an unproven claim",r.s===422);
await call(own,"DELETE","/admin/agents/"+id);r=await call(tok,"GET","/me");t("Its access stops the moment it is revoked",r.s===401);
const f=rows.filter(x=>x[0]==="FAIL").length;console.log(f?`\n${f} FAILED. Do not rely on this integration yet.`:"\nAll API-side checks passed. Now run the same calls from the real ChatGPT scheduled task (T003_TEST_PLAN.md).");process.exit(f?1:0);
