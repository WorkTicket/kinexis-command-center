// Usage:  node scripts/import-crm.mjs KINEXIS_Lead_CRM.xlsx                       (preview only, changes nothing)
//         KX_TOKEN=<owner token> node scripts/import-crm.mjs KINEXIS_Lead_CRM.xlsx --apply --url https://YOUR-WORKER --batch crm-2026-11-26
// Needs: npm install xlsx   (only for this script). The token is read from the environment, never from arguments.
import {readFileSync,writeFileSync} from "node:fs";import {mapRows,DEFAULT_RULES} from "../src/import-map.js";
const args=process.argv.slice(2),file=args.find(a=>!a.startsWith("--")),opt=n=>{const i=args.indexOf("--"+n);return i>=0?args[i+1]:null};
if(!file){console.error("Give the path to the .xlsx file");process.exit(1)}
const XLSX=(await import("xlsx")).default;const wb=XLSX.read(readFileSync(file));
const sn=wb.SheetNames.find(n=>n.toLowerCase()==="leads");if(!sn){console.error("No Leads tab. Tabs found: "+wb.SheetNames.join(", "));process.exit(1)}
const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{defval:""});
let rules=DEFAULT_RULES;try{rules={...DEFAULT_RULES,...JSON.parse(readFileSync(new URL("./import-rules.json",import.meta.url),"utf8"))}}catch{}
const batch=opt("batch")||"crm-"+new Date().toISOString().slice(0,10),res=mapRows(rows,rules,batch);
console.log(`Rows read: ${rows.length}\nWill import: ${res.leads.length}\nBy status: ${JSON.stringify(res.stats)}`);
console.log("Columns not imported: "+(res.unmapped.join(", ")||"none"));
for(const i of res.issues)console.log(`  [${i.level}] ${i.id||(i.row?"row "+i.row:"")} ${i.msg}`);
writeFileSync("import-preview.json",JSON.stringify(res,null,1));console.log("\nFull preview saved to import-preview.json. Nothing was changed.");
if(args.includes("--apply")){const url=opt("url"),tok=process.env.KX_TOKEN;if(!url||!tok){console.error("--apply needs --url and the KX_TOKEN environment variable");process.exit(1)}
 let ok=0;const bad=[];for(const l of res.leads){const r=await fetch(url+"/leads",{method:"POST",headers:{authorization:"Bearer "+tok,"content-type":"application/json","idempotency-key":batch+":"+(l.id||l.name)},body:JSON.stringify(l)});
  const j=await r.json();if(r.ok){ok++;if(j.notes&&j.notes.length)console.log(`  ${l.id||l.name}: ${j.status} (${j.notes.join("; ")})`)}else bad.push(`${l.id||l.name}: ${j.error}`)}
 console.log(`\nImported ${ok}. Skipped ${bad.length}.${bad.length?"\n  "+bad.join("\n  "):""}\nTo undo: POST ${url}/admin/imports/${batch}/rollback (removes untouched imported leads).`)}
