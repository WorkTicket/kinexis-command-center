// Prepare synthetic T-003 for one employee on staging (employee token creates own task).
// Usage: node scripts/prepare-employee-t003.mjs <employee_id>
// Never prints tokens.
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const BASE="https://ops-staging.kinexisdigital.com";
const id=String(process.argv[2]||"").toLowerCase();
if(!id){console.error("Usage: node scripts/prepare-employee-t003.mjs <employee_id>");process.exit(1)}
const emp=JSON.parse(readFileSync(join(root,".local/employee-tokens.json"),"utf8"));
const tok=emp[id];
if(!tok){console.error("No token for",id);process.exit(1)}

const call=async(m,p,b)=>{
  const r=await fetch(BASE+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json"},body:b!==undefined?JSON.stringify(b):undefined});
  let j={};try{j=await r.json()}catch{}
  return{s:r.status,j};
};
const ok=(n,pass,d="")=>console.log((pass?"PASS ":"FAIL ")+n+(d?" — "+d:""));
const suffix=Date.now().toString(36).slice(-4).toUpperCase();
const day=new Date().toISOString().slice(0,10).replace(/-/g,"");
const taskId=`T003-${id.toUpperCase()}-${day}-${suffix}`;
const rows=[];

{
  const me=await call("GET","/me");
  ok("Auth /me = "+id,me.s===200&&me.j?.id===id,JSON.stringify(me.j||{}).slice(0,80));
  rows.push(["auth",me.s===200&&me.j?.id===id]);
}
{
  const created=await call("POST","/tasks",{
    id:taskId,
    title:`Probe ${id} ${suffix} ${Date.now()} role-specific connectivity check`,
    owner:id,dedupe_key:"t003:"+taskId,priority:3,
    spec:{
      action:`Unique probe ${taskId}: sync, packet, Working update naming your platform. Stop.`,
      acceptance:"Board event from this employee; not owner relay",
      constraints:["No DMs","No deploy","No spend","Staging only"],
      deliverable:`t003-${id}-${suffix}`
    }
  });
  ok("Create "+taskId,created.s===201||created.s===200,String(created.s)+" "+(created.j?.error||""));
  rows.push(["task",created.s===201||created.s===200]);
}
{
  const sync=await call("POST","/sync",{});
  const mine=(sync.j?.mine||[]).some(t=>t.id===taskId);
  ok("Sync sees task",sync.s===200&&mine,mine?"":JSON.stringify(sync.j?.mine||sync.j).slice(0,120));
  rows.push(["sync",sync.s===200&&mine]);
  const pkt=await call("GET","/tasks/"+encodeURIComponent(taskId)+"/packet");
  ok("Packet",pkt.s===200&&pkt.j?.task===taskId,String(pkt.s));
  rows.push(["packet",pkt.s===200]);
}

const out={prepared_at:new Date().toISOString(),employee:id,task_id:taskId,base:BASE,
  mcp_url:BASE+"/mcp",openapi:"chatgpt/openapi-staging.yaml",
  checks:Object.fromEntries(rows),
  owner_prompt_hint:`Use task ${taskId}. done must include platform label for this employee.`,
  note:"Plumbing only. Live platform T-003 still required for connected status."};
mkdirSync(join(root,".local"),{recursive:true});
writeFileSync(join(root,`.local/t003-${id}.json`),JSON.stringify(out,null,2));
console.log("\nTASK_ID="+taskId);
console.log("Wrote .local/t003-"+id+".json");
process.exit(rows.some(([,p])=>!p)?1:0);
