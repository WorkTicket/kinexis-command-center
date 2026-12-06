// $0 autopilot: runs from the Worker cron. Two jobs:
// 1) seedWeeklyTasks: deterministic, no AI. Gives every seat one recurring task per ISO week so the board never sits empty.
// 2) draftWithAI: optional. Uses Cloudflare Workers AI (free daily allowance, binding "AI") to write DRAFT work for seats
//    that cannot run unattended (ChatGPT Projects). Drafts are always UNVERIFIED, never Done, never sent, never deployed.
export const PLAYBOOK={
 seo:{title:"Weekly SEO opportunities",action:"List 5 keyword or page opportunities for kinexisdigital.com for small local businesses, each with the page to change and why.",deliverable:"5 ranked opportunities"},
 sales:{title:"Weekly sales follow-ups",action:"Draft follow-up messages for leads due a follow-up and 3 proposal talking points. Do not send anything.",deliverable:"Draft follow-ups for Colton to send"},
 social:{title:"Weekly Facebook content",action:"Draft 3 organic Facebook posts for local-business owners. Drafts only.",deliverable:"3 post drafts"},
 copywriter:{title:"Weekly website copy improvement",action:"Propose one copy improvement for the highest-traffic page with before and after text.",deliverable:"Before/after copy"},
 niche:{title:"Weekly niche research",action:"Name 3 local-business niches likely to need a website and the evidence a lead exists.",deliverable:"3 niches with reasons"},
 reputation:{title:"Weekly local presence check",action:"List 5 listing or review actions to improve local visibility.",deliverable:"5 actions"},
 reporting:{title:"Weekly performance summary",action:"Summarize this week's funnel, leads and search clicks from the Ops scorecard. Mark anything unverified.",deliverable:"One-page summary"},
 qa:{title:"Weekly QA check",action:"List what changed this week and the 5 checks to run before any release.",deliverable:"QA checklist"},
 compliance:{title:"Weekly compliance review",action:"Review outreach rules (5 DMs/day, do-not-contact, copy check) and list any risks.",deliverable:"Risk list"},
 support:{title:"Weekly client support review",action:"List open client issues and the next response for each.",deliverable:"Issue list"},
 onboarding:{title:"Weekly onboarding review",action:"List clients awaiting onboarding steps and what is missing from each.",deliverable:"Onboarding status"},
 design:{title:"Weekly UX improvement",action:"Propose one conversion improvement to the site with a rough layout description.",deliverable:"One proposal"},
 graphics:{title:"Weekly graphics brief",action:"Write a brief for 2 social graphics (text, layout, colors).",deliverable:"2 briefs"},
 coding:{title:"Weekly engineering backlog",action:"List the top 3 engineering tasks by impact with acceptance tests.",deliverable:"3 scoped tasks"}
};
const LIVE=new Set(["interactive_direct","scheduled_autonomous"]);
const isoWeek=ms=>{const d=new Date(ms),t=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())),n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);
 const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return t.getUTCFullYear()+String(Math.ceil(((t-y0)/864e5+1)/7)).padStart(2,"0")};
export async function seedWeeklyTasks(h){
 const wk=isoWeek(h.now),made=[];
 for(const [seat,p] of Object.entries(PLAYBOOK)){
  if(!await h.one("SELECT 1 FROM agents WHERE id=? AND active=1",seat))continue;
  const id=`AUTO-${seat.toUpperCase()}-${wk}`;
  if(await h.one("SELECT 1 FROM tasks WHERE id=? OR dedupe_key=?",id,id))continue;
  await h.run("INSERT INTO tasks(id,title,owner,status,spec,dedupe_key,priority,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)",
   id,p.title+" ("+wk+")",seat,"Ready",JSON.stringify({action:p.action,deliverable:p.deliverable,acceptance:"Draft delivered and reviewed by Colton",constraints:["Draft only","Never send, deploy, spend or contact customers"]}),id,3,h.now,h.now);
  made.push(id)}
 return made}
// Words the server treats as unproven claims. Drafts are rewritten so they are never mistaken for facts.
const soften=s=>String(s).replace(/\b(deployed|live|published|sent|approved|merged|passed)\b/gi,m=>m[0]+"*"+m.slice(2)+" (unproven claim)");
export async function draftWithAI(h,{max=4,model="@cf/meta/llama-3.1-8b-instruct"}={}){
 if(!h.env.AI||h.env.AUTOPILOT!=="on")return{skipped:true,reason:"Set var AUTOPILOT=on and add the [ai] binding to enable"};
 const seats=await h.all("SELECT agent_id FROM agent_profiles WHERE model_family='openai' AND integration_mode NOT IN ('interactive_direct','scheduled_autonomous')");
 const out=[];
 for(const {agent_id:seat} of seats){
  if(out.length>=max)break;
  const t=await h.one("SELECT * FROM tasks WHERE owner=? AND status='Ready' AND awaiting_colton=0 ORDER BY priority,created_at LIMIT 1",seat);
  if(!t)continue;
  if(await h.one("SELECT 1 FROM task_events WHERE task_id=? AND relayed_by='workers-ai-autopilot'",t.id))continue;
  const packet=await h.packet(t);
  let text;
  try{
   const r=await h.env.AI.run(model,{max_tokens:700,messages:[
    {role:"system",content:"You are the "+seat+" employee of Kinexis Digital, a small web agency for local businesses. Write a concise DRAFT deliverable for the task. Do not claim anything was sent, published or verified. If you lack data, say what is missing."},
    {role:"user",content:JSON.stringify(packet).slice(0,3000)}]});
   text=(r&&(r.response||r.result?.response))||""
  }catch(e){out.push({task:t.id,seat,ok:false,error:String(e.message||e).slice(0,120)});continue}
  if(!text.trim())continue;
  await h.post(seat,t.id,{status:"Working",done:"DRAFT (unverified, free Workers AI): "+soften(text).slice(0,1500),proof_label:"UNVERIFIED",next:"Colton or the live ChatGPT seat reviews this draft before use",relayed_by:"workers-ai-autopilot"});
  out.push({task:t.id,seat,ok:true})}
 return{drafted:out}}
