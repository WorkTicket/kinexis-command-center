// Registers the 17 logical AI employees with profiles. Creates tokens for missing agents.
// Usage: KX_TOKEN=<owner> node scripts/seed-roles.mjs https://YOUR-WORKER
// Prints tokens once for newly created agents. Existing agents only get profile upserts.
import {ROLES,CONSTITUTION_VERSION} from "../src/roles.js";
const url=process.argv[2],tok=process.env.KX_TOKEN;
if(!url||!tok){console.error("Usage: KX_TOKEN=... node scripts/seed-roles.mjs https://YOUR-WORKER");process.exit(1)}
const H={authorization:"Bearer "+tok,"content-type":"application/json"};
const call=async(m,p,b)=>{const r=await fetch(url+p,{method:m,headers:H,body:b?JSON.stringify(b):undefined});const j=await r.json().catch(()=>({}));return{s:r.status,b:j}};
console.log("Constitution version:",CONSTITUTION_VERSION);
for(const role of ROLES){
  const tryCreate=await call("POST","/admin/agents",{id:role.id,name:role.name,scopes:role.scopes});
  if(tryCreate.s===201)console.log("CREATED",role.id,"token:",tryCreate.b.token);
  else if(tryCreate.s===409)console.log("exists ",role.id);
  else console.log("note  ",role.id,tryCreate.s,tryCreate.b.error||"");
  const prof=await call("POST","/admin/agents/"+role.id+"/profile",{
    role_title:role.name,model_family:role.model_family,objectives:role.objectives,kpi:role.kpi,
    constitution_version:CONSTITUTION_VERSION,integration_mode:"unverified"
  });
  console.log(prof.s===200||prof.s===201?"profile":"FAIL profile",role.id,prof.b.error||"ok");
}
console.log("\nMark integration_mode verified|relay_only|disabled after T-003. Tokens above are shown once.");
