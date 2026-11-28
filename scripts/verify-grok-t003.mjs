// Verify live Grok Bot T-003 evidence on staging. Never prints tokens.
// Usage: node scripts/verify-grok-t003.mjs [TASK_ID]
import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const BASE="https://ops-staging.kinexisdigital.com";
const emp=JSON.parse(readFileSync(join(root,".local/employee-tokens.json"),"utf8"));
const grokTok=emp.grok;
const own=existsSync(join(root,".local/staging-owner-token.txt"))
  ?readFileSync(join(root,".local/staging-owner-token.txt"),"utf8").trim():null;
let AH={};
try{const acc=JSON.parse(readFileSync(join(root,".local/access-service-token.json"),"utf8"));AH={"CF-Access-Client-Id":acc.client_id,"CF-Access-Client-Secret":acc.client_secret}}catch{}

let taskId=process.argv[2];
if(!taskId&&existsSync(join(root,".local/grok-t003-prepare.json"))){
  taskId=JSON.parse(readFileSync(join(root,".local/grok-t003-prepare.json"),"utf8")).task_id;
}
if(!taskId)taskId="T003-GROK-20261128-3QBZ";

const call=async(tok,m,p,b,extra={})=>{
  const r=await fetch(BASE+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json",...extra},body:b!==undefined?JSON.stringify(b):undefined});
  let j={};try{j=await r.json()}catch{}
  return{s:r.status,j};
};
const ok=(n,pass,d="")=>console.log((pass?"PASS ":"FAIL ")+n+(d?" — "+d:""));

const out={verified_at:new Date().toISOString(),task_id:taskId,board:null,audit:null,fact:null};

// 1) Board / task history as grok
{
  const th=await call(grokTok,"GET","/tasks/"+encodeURIComponent(taskId));
  const events=th.j?.events||[];
  const uiHit=events.find(e=>e.agent==="grok"&&/Grok Bot UI|Received T-003 synthetic assignment/i.test(e.done||""));
  const anyGrok=events.filter(e=>e.agent==="grok");
  const pass=th.s===200&&!!uiHit;
  ok("Board task has grok UI update",pass,uiHit?`${uiHit.status} | ${uiHit.done} | ${uiHit.proof_label}`:`events=${anyGrok.length} status=${th.s}`);
  out.board={ok:pass,status:th.j?.status,owner:th.j?.owner,grok_events:anyGrok.map(e=>({ts:e.ts,status:e.status,done:e.done,proof_label:e.proof_label,relayed_by:e.relayed_by}))};
}

// 2) Owner audit (needs Access JWT; service token may fail — report honestly)
{
  let aud={s:0,j:{}};
  if(own)aud=await call(own,"GET","/admin/grok/audit",undefined,AH);
  const rows=aud.j?.recent_audit||[];
  const syncs=rows.filter(a=>a.agent==="grok"&&a.method==="POST"&&(a.path==="/sync"||a.path.startsWith("/sync")));
  // MCP tools dispatch in-process to /sync — those should appear as POST /sync
  const pass=aud.s===200&&syncs.length>0;
  ok("Audit has POST /sync for grok",pass,aud.s!==200?`HTTP ${aud.s} ${aud.j?.error||"(Access login may be required)"}`:`${syncs.length} sync row(s); latest ${syncs[0]?new Date(syncs[0].ts).toISOString():"—"}`);
  out.audit={ok:pass,http:aud.s,error:aud.j?.error||null,sync_count:syncs.length,sample:syncs.slice(0,5).map(a=>({path:a.path,status:a.status,ts:a.ts}))};
  if(aud.s===200){
    const ev=(aud.j?.recent_events||[]).filter(e=>e.task_id===taskId);
    out.audit.task_events=ev.map(e=>({done:e.done,ts:e.ts,agent:e.agent}));
  }
}

// 3) Record fact only if Board UI update verified (audit preferred but Board is decisive for interactive_direct)
const boardOk=out.board?.ok;
const auditOk=out.audit?.ok;
const classValue="interactive_direct:2026-11-28";
if(boardOk){
  // Try owner fact write; if Access blocks, write local evidence file for Cursor docs
  let factOk=false;
  if(own&&auditOk){
    const f=await call(own,"POST","/facts",{
      key:"t003.grok",value:classValue,
      source:"Verified: Grok Bot MCP interactive T-003 on staging; Board event from grok; audit POST /sync",
      verified:true,tags:["t003","connectivity","grok"]
    },AH);
    factOk=f.s===200||f.s===201;
    ok("Recorded fact t003.grok",factOk,factOk?classValue:(f.j?.error||String(f.s)));
    if(factOk){
      await call(own,"POST","/admin/agents/grok/profile",{
        model_family:"xai",role_title:"Grok Operations Coordinator",
        integration_mode:"interactive_direct",
        objectives:"Primary automation coordinator — interactive MCP verified; weekday routine armed",
        kpi:"Verified Ops sync cycles and completed operational tasks"
      },AH);
    }
  }else{
    ok("Recorded fact t003.grok via API",false,"Owner Access JWT required for /facts — writing local evidence for docs");
  }
  out.fact={key:"t003.grok",value:classValue,api_recorded:factOk,board_verified:true,audit_verified:!!auditOk};
}else{
  ok("Recorded fact t003.grok",false,"Board UI update not found — not recording");
  out.fact={recorded:false};
}

writeFileSync(join(root,".local/grok-t003-verify.json"),JSON.stringify(out,null,2));
console.log("\nWrote .local/grok-t003-verify.json");
const pass=boardOk&&(auditOk||out.board.grok_events?.length>0);
console.log(pass?"\nVERDICT: interactive_direct evidence present.":"\nVERDICT: incomplete — see FAILs.");
process.exit(boardOk?0:1);
