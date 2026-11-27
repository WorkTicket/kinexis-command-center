// Imports the Google Doc board history as an ARCHIVE (searchable by ID, never in agents' queues).
// Export the doc first: Google Docs > File > Download > Plain text (.txt).
// Preview:  node scripts/import-board.mjs board.txt
// Apply:    KX_TOKEN=<owner token> node scripts/import-board.mjs board.txt --apply --url https://YOUR-WORKER [--activate]
// --activate also creates UNASSIGNED tasks (in the open pool) for IDs whose latest line still looks open, so you can triage them.
import {readFileSync} from "node:fs";import {parseBoard,openIds} from "../src/board-parse.js";
const a=process.argv.slice(2),file=a.find(x=>!x.startsWith("--")),opt=n=>{const i=a.indexOf("--"+n);return i>=0?a[i+1]:null};
if(!file){console.error("Give the path to the exported .txt file");process.exit(1)}
const entries=parseBoard(readFileSync(file,"utf8")),open=openIds(entries),ids=new Set(entries.map(e=>e.ref_id));
console.log(`Lines parsed: ${entries.length}\nDistinct IDs: ${ids.size}\nMarked superseded/closed in the doc: ${entries.filter(e=>e.tag).length}\nLooks still open (latest line): ${open.length}`);
for(const o of open.slice(0,40))console.log(`  ${o.id}  ${o.title}`);if(open.length>40)console.log(`  ...and ${open.length-40} more`);
if(a.includes("--apply")){const url=opt("url"),tok=process.env.KX_TOKEN;if(!url||!tok){console.error("--apply needs --url and the KX_TOKEN environment variable");process.exit(1)}
 const src="agent-board-"+new Date().toISOString().slice(0,10),H={authorization:"Bearer "+tok,"content-type":"application/json"};let added=0,dups=0;
 for(let i=0;i<entries.length;i+=100){const r=await fetch(url+"/admin/archive",{method:"POST",headers:H,body:JSON.stringify({source:src,lines:entries.slice(i,i+100).map(({line_no,ref_id,tag,text})=>({line_no,ref_id,tag,text}))})});const j=await r.json();if(!r.ok){console.error(j.error);process.exit(1)}added+=j.added;dups+=j.duplicates}
 console.log(`\nArchived ${added} new lines (${dups} already there).`);
 if(a.includes("--activate")){let n=0,sk=0;for(const o of open){const r=await fetch(url+"/tasks",{method:"POST",headers:H,body:JSON.stringify({id:o.id.toUpperCase(),title:o.title,owner:"unassigned",priority:3,dedupe_key:"board:"+o.id,spec:{action:o.title,evidence_refs:["archive:"+o.id]}})});r.ok?n++:sk++}console.log(`Created ${n} open-pool tasks. Skipped ${sk} (already exist, duplicates, or invalid IDs).`)}}
else console.log("\nNothing was changed. Add --apply to archive it.");
