// Verify live T-003 for an employee (Board event + D1 audit). Never prints tokens.
// Usage: node scripts/verify-employee-t003.mjs <employee_id> [task_id] [done_substring]
import {readFileSync,writeFileSync,existsSync,mkdirSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {execSync} from "node:child_process";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const npx=process.platform==="win32"?"npx.cmd":"npx";
const wrangleCmd=(sqlOrFile)=>{
  if(sqlOrFile.endsWith(".sql"))return execSync(`${npx} wrangler d1 execute kinexis-ops-staging --remote --file ${JSON.stringify(sqlOrFile)}`,{cwd:root,encoding:"utf8",shell:true});
  return execSync(`${npx} wrangler d1 execute kinexis-ops-staging --remote --command ${JSON.stringify(sqlOrFile)}`,{cwd:root,encoding:"utf8",shell:true});
};
const BASE="https://ops-staging.kinexisdigital.com";
const id=String(process.argv[2]||"").toLowerCase();
const doneHint=process.argv[4]||"T-003";
if(!id){console.error("Usage: node scripts/verify-employee-t003.mjs <id> [task_id] [done_substring]");process.exit(1)}
const emp=JSON.parse(readFileSync(join(root,".local/employee-tokens.json"),"utf8"));
const tok=emp[id];
let taskId=process.argv[3];
if(!taskId&&existsSync(join(root,`.local/t003-${id}.json`)))taskId=JSON.parse(readFileSync(join(root,`.local/t003-${id}.json`),"utf8")).task_id;
if(!taskId){console.error("task_id required");process.exit(1)}

const call=async(m,p,b)=>{
  const r=await fetch(BASE+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json"},body:b!==undefined?JSON.stringify(b):undefined});
  let j={};try{j=await r.json()}catch{}
  return{s:r.status,j};
};
const ok=(n,pass,d="")=>console.log((pass?"PASS ":"FAIL ")+n+(d?" — "+d:""));

const th=await call("GET","/tasks/"+encodeURIComponent(taskId));
const events=th.j?.events||[];
const hit=events.find(e=>e.agent===id&&e.relayed_by==null&&String(e.done||"").includes(doneHint));
ok("Board event from "+id+" (not relay)",!!hit,hit?String(hit.done):`events=${events.length} http=${th.s}`);

let auditOk=false,auditId=null;
try{
  const sql=`SELECT id,agent,method,path,status,ts FROM audit WHERE agent='${id}' AND method='POST' AND path='/sync' AND status=200 ORDER BY id DESC LIMIT 5;`;
  const raw=wrangleCmd(sql);
  auditOk=raw.includes('"path": "/sync"')&&raw.includes(`"agent": "${id}"`);
  const m=raw.match(/"id":\s*(\d+)/);
  auditId=m?m[1]:null;
  ok("Audit POST /sync for "+id,auditOk,auditId?`latest id=${auditId}`:raw.slice(0,200).replace(/\s+/g," "));
}catch(e){
  ok("Audit POST /sync for "+id,false,String(e.message||e).slice(0,160));
}

const utc=new Date().toISOString().slice(0,10);
const classValue=`interactive_direct:${utc}`;
const out={employee:id,task_id:taskId,board_ok:!!hit,audit_ok:auditOk,class:hit&&auditOk?classValue:null,audit_id:auditId,hit:hit||null,verified_at:new Date().toISOString()};
mkdirSync(join(root,".local"),{recursive:true});
writeFileSync(join(root,`.local/t003-${id}-verify.json`),JSON.stringify(out,null,2));

if(hit&&auditOk){
  const factSql=join(root,`.local/t003-${id}-fact.sql`);
  writeFileSync(factSql,[
    `INSERT INTO fact_versions(key,value,source,verified,tags,by,ts) VALUES('t003.${id}','${classValue}','Verified live T-003 Board+audit for ${id}',1,'t003,connectivity,${id}','colton',strftime('%s','now')*1000);`,
    `UPDATE agent_profiles SET integration_mode='interactive_direct',updated_at=strftime('%s','now')*1000 WHERE agent_id='${id}';`,
    `INSERT INTO agent_profiles(agent_id,role_title,model_family,objectives,kpi,constitution_version,integration_mode,permitted_tools,prohibited,updated_at)`,
    `SELECT '${id}','${id}','unknown','','','2026-11-27','interactive_direct','[]','[]',strftime('%s','now')*1000`,
    `WHERE NOT EXISTS (SELECT 1 FROM agent_profiles WHERE agent_id='${id}');`
  ].join("\n"));
  try{
    wrangleCmd(factSql);
    ok("Recorded t003."+id,true,classValue);
  }catch(e){ok("Recorded t003."+id,false,String(e.message||e).slice(0,100))}
}

console.log(hit&&auditOk?"\nVERDICT: interactive_direct evidence OK":"\nVERDICT: incomplete");
process.exit(hit&&auditOk?0:1);
