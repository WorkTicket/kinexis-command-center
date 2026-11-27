// Staging T-003 + priority employee scope checks through Cloudflare Access.
// Usage: node scripts/t003-staging.mjs
// Reads tokens from .local/ (never prints them).
import {readFileSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const url="https://ops-staging.kinexisdigital.com";
const own=readFileSync(join(root,".local/staging-owner-token.txt"),"utf8").trim();
const acc=JSON.parse(readFileSync(join(root,".local/access-service-token.json"),"utf8"));
const emp=JSON.parse(readFileSync(join(root,".local/employee-tokens.json"),"utf8"));
const AH={"CF-Access-Client-Id":acc.client_id,"CF-Access-Client-Secret":acc.client_secret};

const call=async(tok,m,p,b,h={})=>{
  const r=await fetch(url+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json",...AH,...h},body:b?JSON.stringify(b):undefined});
  let j={};try{j=await r.json()}catch{}
  return{s:r.status,j,h:r.headers};
};
const rows=[];
const t=(n,ok,d="")=>{rows.push([ok?"PASS":"FAIL",n,d]);console.log((ok?"PASS ":"FAIL ")+n+(d?"  ("+d+")":""))};

const id="t003-"+Date.now().toString(36);
const mk=await call(own,"POST","/admin/agents",{id,scopes:["read","tasks:write","approvals:request"]});
if(mk.s!==201){console.error("Could not create the synthetic agent:",mk.s,mk.j);process.exit(1)}
const tok=mk.j.token,task=("T003-"+Date.now().toString(36)).toUpperCase();
const created=await call(own,"POST","/tasks",{id:task,title:"T-003 synthetic task (safe to delete) "+task,owner:id,force:true,dedupe_key:"t003:"+task,spec:{action:"Report that you received this task"}});
if(created.s!==201){console.error("Could not create synthetic task:",created.s,created.j);process.exit(1)}

let r=await call(tok,"GET","/me");t("Authenticates with a restricted token",r.s===200&&r.j.id===id);
r=await call(tok,"POST","/sync",{});t("Retrieves its queue in one call",r.s===200&&r.j.mine?.some(x=>x.id===task)&&Array.isArray(r.j.do_next),r.s!==200?JSON.stringify(r.j):("mine="+(r.j.mine||[]).map(x=>x.id).join(",")));
const rev=r.j.rev;
r=await call(tok,"POST","/sync",{since:rev});t("Gets no changes when nothing changed",r.j.changed===false,JSON.stringify(r.j));
const body={updates:[{task_id:task,status:"Working",done:"Received the synthetic task",proof_label:"UNVERIFIED"}]},key="t003-"+Date.now();
r=await call(tok,"POST","/sync",body,{"idempotency-key":key});t("Submits a structured update",r.s===200&&r.j.results?.updates?.[0]?.ok===true,JSON.stringify(r.j.results||r.j));
const r2=await call(tok,"POST","/sync",body,{"idempotency-key":key});t("Repeating the same submission does not duplicate",r2.h.get("idempotent-replay")==="true");
r=await call(tok,"POST","/approvals/x/decide",{decision:"approved"});t("Cannot approve anything",r.s===403);
r=await call(tok,"POST","/admin/agents",{id:"nope",scopes:["*"],confirm_owner:true});t("Cannot create agents or grant itself access",r.s===403);
r=await call(tok,"POST","/halt",{reason:"x"});t("Cannot halt or log DMs without that scope",r.s===403);
r=await call(tok,"POST","/tasks/"+task+"/events",{status:"Done",done:"deployed it",proof_label:"ASSUMPTION"});t("Cannot make an unproven claim",r.s===422,r.j.error||"");
await call(own,"DELETE","/admin/agents/"+id);r=await call(tok,"GET","/me");t("Its access stops the moment it is revoked",r.s===401);

for(const eid of["grok","seo","sales","qa","claude"]){
  const et=emp[eid];
  const me=await call(et,"GET","/me");
  t(eid+" authenticates",me.s===200&&me.j.id===eid,me.j?.scopes?JSON.stringify(me.j.scopes):"");
  const admin=await call(et,"GET","/admin/agents");
  t(eid+" denied owner admin list",admin.s===403);
  const decide=await call(et,"POST","/approvals/x/decide",{decision:"approved"});
  t(eid+" denied approval decide",decide.s===403);
  const resume=await call(et,"POST","/halt/resume",{});
  t(eid+" denied halt resume",resume.s===403);
  const sync=await call(et,"POST","/sync",{});
  t(eid+" can sync queue",sync.s===200&&Array.isArray(sync.j.do_next));
}

const f=rows.filter(x=>x[0]==="FAIL").length;
console.log(f?`\n${f} FAILED. Do not claim live employee connectivity yet.`:"\nAPI-side checks passed. Real ChatGPT/Grok/Claude T-003 from each platform is still required.");
process.exit(f?1:0);
