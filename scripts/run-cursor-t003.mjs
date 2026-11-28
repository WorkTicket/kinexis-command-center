// Live Cursor employee T-003 from this workspace. Never prints tokens.
import {readFileSync,writeFileSync} from "node:fs";
import {join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
execFileSync("node",[join(root,"scripts/prepare-employee-t003.mjs"),"cursor"],{stdio:"inherit"});
const prep=JSON.parse(readFileSync(join(root,".local/t003-cursor.json"),"utf8"));
const BASE=prep.base;
const tok=JSON.parse(readFileSync(join(root,".local/employee-tokens.json"),"utf8")).cursor;
const taskId=prep.task_id;
const call=async(m,p,b)=>{
  const r=await fetch(BASE+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json","idempotency-key":crypto.randomUUID()},body:b!==undefined?JSON.stringify(b):undefined});
  let j={};try{j=await r.json()}catch{}
  return{s:r.status,j};
};
const upd=await call("POST","/sync",{updates:[{task_id:taskId,status:"Working",done:"Received T-003 synthetic assignment from Cursor workspace",proof_label:"UNVERIFIED"}]});
if(!(upd.s===200&&upd.j?.results?.updates?.[0]?.ok)){console.error("Update failed",upd.s,upd.j);process.exit(1)}
console.log("Cursor update ok for",taskId);
execFileSync("node",[join(root,"scripts/verify-employee-t003.mjs"),"cursor",taskId,"from Cursor workspace"],{stdio:"inherit"});
