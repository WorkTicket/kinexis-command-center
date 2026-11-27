// Local preview with DEMO data. Nothing here touches Cloudflare. Run: npm run dev
import {DatabaseSync} from "node:sqlite";import {readFileSync} from "node:fs";import {createServer} from "node:http";import {randomBytes,createHash} from "node:crypto";
import {handle} from "../src/app.js";
const raw=new DatabaseSync(":memory:");raw.exec(readFileSync(new URL("../schema.sql",import.meta.url),"utf8"));
const wrap=sql=>{const st=raw.prepare(sql);return{bind:(...a)=>({_run:()=>st.run(...a),first:async()=>st.get(...a)??null,all:async()=>({results:st.all(...a)}),run:async()=>st.run(...a)})}};
const env={DB:{prepare:wrap,batch:async s=>{raw.exec("BEGIN");try{s.forEach(x=>x._run());raw.exec("COMMIT")}catch(e){raw.exec("ROLLBACK");throw e}return[]}}};
const OWNER="kx_"+randomBytes(32).toString("hex");
raw.prepare("INSERT INTO agents(id,name,token_hash,scopes,created_at) VALUES(?,?,?,?,?)").run("colton","Colton",createHash("sha256").update(OWNER).digest("hex"),'["*"]',Date.now());
const call=async(tok,m,p,b)=>{const r=await handle(new Request("http://x"+p,{method:m,headers:{authorization:"Bearer "+tok,"content-type":"application/json"},body:b?JSON.stringify(b):undefined}),env);return r.json()};
const tk={};const GPT=["read","tasks:write","approvals:request"];
for(const [id,sc] of [["grok",["read","goals:write","metrics:write","leads:write","dm:log","tasks:write","approvals:request","releases:write","routines:write"]],["seo",GPT],["copywriter",GPT],["sales",GPT],["social",GPT],["qa",GPT],["coding",[...GPT,"releases:write"]]])tk[id]=(await call(OWNER,"POST","/admin/agents",{id,scopes:sc})).token;
if(process.argv.includes("--demo")){
 await call(tk.grok,"POST","/goals",{id:"G-REVENUE",title:"DEMO: first 3 paying clients",target:3,metric:"clients",due:"2026-12-17"});
 await call(tk.grok,"POST","/goals",{id:"G-SEARCH",title:"DEMO: 20 Search Console clicks a day",target:20,metric:"clicks/day",due:"2027-02-15"});
 await call(tk.grok,"POST","/goals/G-SEARCH/progress",{value:1,proof:"GSC export demo"});
 await call(tk.sales,"POST","/tasks",{id:"KX-SALES-001",title:"DEMO: handle Wolf + Fast Street replies",goal_id:"G-REVENUE"});
 await call(tk.seo,"POST","/tasks",{id:"KX-SEO-001",title:"DEMO: ES plumbing page brief",goal_id:"G-SEARCH"});
 await call(tk.seo,"POST","/tasks/KX-SEO-001/events",{status:"Waiting",awaiting_colton:true,done:"Brief drafted",need:"Colton: pick the primary query",next:"Hand to Copywriter"});
 await call(tk.coding,"POST","/approvals",{type:"deploy",target:"4eebdfca0a73e5668a4783ebe0d7f8cecbd2dac3 on Worker kinexis-digital",command:"npm run deploy:worker"});
 await call(tk.grok,"POST","/leads",{name:"DEMO Juan Handyman",city:"Wichita",state:"KS",page_url:"https://facebook.com/demo1",last_post:new Date(Date.now()-3*864e5).toISOString().slice(0,10),detail:"posts before and after deck photos",draft:"Hi, I’m Colton with Kinexis Digital. I saw your deck project photos. Do you have a website for the business yet?"});
 await call(tk.grok,"POST","/leads",{name:"DEMO Boise Handyman",city:"Boise",state:"ID",page_url:"https://facebook.com/demo2",last_post:new Date(Date.now()-5*864e5).toISOString().slice(0,10),detail:"snow removal crew"});
 await call(tk.sales,"POST","/messages",{to:"copywriter",task_id:"KX-SALES-001",kind:"question",body:"DEMO: need a one-line preview follow-up in playbook v2 voice."});
 const cid=(await call(tk.seo,"POST","/conflicts",{task_id:"KX-SEO-001",topic:"DEMO: is the lead guarantee 30 or 60 days?",position:"30 days",evidence:"old page"})).id;
 await call(tk.copywriter,"POST","/opportunities",{title:"DEMO: add a roofing cost FAQ",why:"55 impressions at position 54 and no clicks",impact:2});
 await call(OWNER,"POST","/facts",{key:"mrr",value:"400",source:"Colton, 2026-11-26: $200 a month from each of 2 clients",verified:true,tags:["revenue"]});
 await call(OWNER,"POST","/facts",{key:"price.website",value:"$97 per month",source:"inventory",verified:false,tags:["pricing"]});
 await call(tk.grok,"POST","/metrics",{name:"gsc_clicks",value:1,unit:"clicks/28d",period_start:"2026-10-25",period_end:new Date(Date.now()-4*864e5).toISOString().slice(0,10),proof:"demo export"});
 await call(tk.grok,"POST","/routines",{id:"lead-search",schedule:"Mon-Sat 10:00 Bogota",owner:"grok",touches_browser:true});}
createServer(async(rq,rs)=>{const ch=[];for await(const c of rq)ch.push(c);const body=Buffer.concat(ch);
 const r=await handle(new Request("http://localhost:8787"+rq.url,{method:rq.method,headers:rq.headers,body:["GET","HEAD"].includes(rq.method)?undefined:body}),env);
 rs.writeHead(r.status,Object.fromEntries(r.headers));rs.end(Buffer.from(await r.arrayBuffer()))}).listen(8787,()=>{
 console.log("Local preview: http://localhost:8787/#t="+OWNER);console.log("Agent tokens (local demo only): "+Object.entries(tk).map(([k,v])=>k+"="+v).join("\n"))});
