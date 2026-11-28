// Prepare Grok Bot T-003 on staging: synthetic task + MCP plumbing (employee token only).
// Usage: node scripts/prepare-grok-t003.mjs
// Reads .local tokens — never prints secrets. Owner Access JWT not required for this path.
import {readFileSync,writeFileSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const BASE="https://ops-staging.kinexisdigital.com";
const emp=JSON.parse(readFileSync(join(root,".local/employee-tokens.json"),"utf8"));
const grokTok=emp.grok;
if(!grokTok){console.error("Missing emp.grok in .local/employee-tokens.json");process.exit(1)}

const call=async(tok,m,p,b,h={})=>{
  const r=await fetch(BASE+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json",...h},body:b!==undefined?JSON.stringify(b):undefined});
  let j={};try{j=await r.json()}catch{}
  return{s:r.status,j};
};
const ok=(n,pass,d="")=>console.log((pass?"PASS ":"FAIL ")+n+(d?" — "+d:""));
const day=new Date().toISOString().slice(0,10).replace(/-/g,"");
const taskId=`T003-GROK-${day}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
const rows=[];

{
  const init=await call(grokTok,"POST","/mcp",{jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"prepare-grok-t003",version:"1.0"}}});
  const pass=init.s===200&&init.j?.result?.serverInfo?.name==="kinexis-ops-mcp";
  ok("MCP initialize",pass,pass?"":JSON.stringify(init.j).slice(0,200));
  rows.push(["mcp_init",pass]);
  const list=await call(grokTok,"POST","/mcp",{jsonrpc:"2.0",id:2,method:"tools/list",params:{}});
  const names=(list.j?.result?.tools||[]).map(t=>t.name);
  const need=["ops_sync","ops_queue","ops_packet","ops_facts","ops_me","ops_propose_decision"];
  const pass2=list.s===200&&need.every(n=>names.includes(n));
  ok("MCP tools/list",pass2,names.join(","));
  rows.push(["mcp_tools",pass2]);
}

{
  const me=await call(grokTok,"POST","/mcp",{jsonrpc:"2.0",id:3,method:"tools/call",params:{name:"ops_me",arguments:{}}});
  const text=me.j?.result?.content?.[0]?.text||"";
  const pass=me.s===200&&!me.j?.result?.isError&&(text.includes('"id": "grok"')||text.includes('"id":"grok"'));
  ok("MCP ops_me = grok",pass,pass?"":text.slice(0,160));
  rows.push(["ops_me",pass]);
}

{
  const created=await call(grokTok,"POST","/tasks",{
    id:taskId,title:"T-003 Grok Bot synthetic — retrieve packet, sync Working, do not DM/deploy",
    owner:"grok",dedupe_key:"t003-grok:"+taskId,priority:3,
    spec:{
      action:"Using MCP only: ops_sync, read do_next, ops_packet for this task, then ops_sync update status Working with done='Received T-003 synthetic assignment' proof_label UNVERIFIED. Then stop.",
      acceptance:"Board shows Working update from agent grok; audit has POST /sync for grok",
      deliverable:"Structured sync update only",
      constraints:["No DMs","No deploy","No spend","No owner token","Staging only"],
      fact_tags:["ops"]
    }
  });
  const okCreate=created.s===201||created.s===200;
  ok("Synthetic task "+taskId,okCreate,String(created.s)+" "+(created.j?.error||created.j?.id||""));
  rows.push(["task",okCreate]);
}
const TID=taskId;

{
  const sync=await call(grokTok,"POST","/mcp",{jsonrpc:"2.0",id:4,method:"tools/call",params:{name:"ops_sync",arguments:{}}});
  const body=sync.j?.result?.content?.[0]?.text||"";
  const pass=sync.s===200&&!sync.j?.result?.isError&&body.includes(TID);
  ok("MCP ops_sync sees "+TID,pass,pass?"":body.slice(0,180));
  rows.push(["sync_sees_task",pass]);
  const pkt=await call(grokTok,"POST","/mcp",{jsonrpc:"2.0",id:5,method:"tools/call",params:{name:"ops_packet",arguments:{task_id:TID}}});
  const ptxt=pkt.j?.result?.content?.[0]?.text||"";
  ok("MCP ops_packet",pkt.s===200&&!pkt.j?.result?.isError&&ptxt.includes(TID),pkt.j?.result?.isError?ptxt.slice(0,120):"");
  rows.push(["packet",pkt.s===200&&!pkt.j?.result?.isError&&ptxt.includes(TID)]);
}

{
  const upd=await call(grokTok,"POST","/mcp",{jsonrpc:"2.0",id:6,method:"tools/call",params:{name:"ops_sync",arguments:{
    updates:[{task_id:TID,status:"Working",done:"Plumbing verify: MCP path submitted T-003 update",proof_label:"UNVERIFIED"}]
  }}});
  const ut=upd.j?.result?.content?.[0]?.text||"";
  const pass=upd.s===200&&!upd.j?.result?.isError&&(/"ok"\s*:\s*true/.test(ut)||ut.includes('"ok":true'));
  ok("MCP ops_sync update",pass,pass?"":ut.slice(0,200));
  rows.push(["sync_update",pass]);
}

{
  const th=await call(grokTok,"GET","/tasks/"+encodeURIComponent(TID));
  const ev=(th.j?.events||[])[0];
  const pass=th.s===200&&th.j?.status==="Working"&&ev?.agent==="grok";
  ok("Task history agent=grok (audit proxy)",pass,ev?`${ev.agent} ${ev.status} ${ev.done}`:String(th.s));
  rows.push(["history",pass]);
}

const out={
  prepared_at:new Date().toISOString(),
  base:BASE,
  task_id:TID,
  mcp_url:BASE+"/mcp",
  additional_monthly_cost_usd:0,
  checks:Object.fromEntries(rows.filter(x=>x[0]!=="task_id_alt")),
  owner_next:[
    "Follow grok-bot/INSTALL.md in Grok Bot UI",
    `Interactive prompt must reference task ${TID}`,
    "After Bot Test: confirm Board + ask Cursor to read /admin/grok/audit (needs Access login)",
    "Optional: set GROK_BOT_WEBHOOK_URL/KEY secrets for CF cron wake"
  ],
  note:"Plumbing proves Worker MCP↔Ops for grok. Live Grok Bot UI install is still required for interactive_direct / scheduled_autonomous."
};
writeFileSync(join(root,".local/grok-t003-prepare.json"),JSON.stringify(out,null,2));
console.log("\nWrote .local/grok-t003-prepare.json (no secrets).");
console.log("TASK_ID="+TID);
console.log("MCP_URL="+BASE+"/mcp");
const failed=rows.filter(([k,p])=>k!=="task_id_alt"&&!p).length;
console.log(failed?`\n${failed} check(s) FAILED.`:"\nAll plumbing checks passed. Owner must complete Grok Bot UI install.");
process.exit(failed?1:0);
