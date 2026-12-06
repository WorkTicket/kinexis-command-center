// ChatGPT (or any seat) asks Grok to run something later or on a repeat.
// Flow: seat POSTs /schedule-requests -> task owned by grok, Waiting until run_at ->
// cron releases it (Ready) and wakes the Grok Bot webhook -> Grok does it and posts Done with proof ->
// the requester gets a message with the result, and a repeating request creates its next occurrence.
// $0: only D1 + cron + the existing Grok Bot routine webhook. No model API.
export const RECUR=["none","daily","weekdays","weekly"];
const DAY=864e5,MAX_OPEN=10,MAX_OCC=60;
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40);
const hourKey=ms=>new Date(ms).toISOString().slice(0,13);
export function nextRun(prev,recur,now){
 let t=prev,n=0;
 do{t+=recur==="weekly"?7*DAY:DAY;if(recur==="weekdays"){const d=new Date(t).getUTCDay();if(d===6)t+=2*DAY;else if(d===0)t+=DAY}}while(t<=now&&++n<400);
 return t}
const parse=s=>{try{return JSON.parse(s||"{}")}catch{return{}}};
export async function createRequest(h,requester,b){
 const title=String(b.title||"").trim().slice(0,120);if(title.length<5)h.bad(400,"title is required (5+ characters)");
 const action=String(b.action||"").trim().slice(0,1500);if(!action)h.bad(400,"action is required: say exactly what Grok should do");
 const recur=b.recurrence||"none";if(!RECUR.includes(recur))h.bad(422,"recurrence must be one of "+RECUR.join(", "));
 let run=b.run_at===undefined||b.run_at===null||b.run_at===""?h.now:(typeof b.run_at==="number"?b.run_at:Date.parse(b.run_at));
 if(!Number.isFinite(run))h.bad(422,"run_at must be an ISO time like 2026-12-08T14:00:00Z");
 if(run>h.now+90*DAY)h.bad(422,"run_at must be within 90 days");
 if(run<h.now-DAY)h.bad(422,"run_at is in the past");
 if(run<h.now)run=h.now;
 const pr=b.priority===undefined?3:b.priority;if(!Number.isInteger(pr)||pr<0||pr>4)h.bad(400,"priority must be 0 (customer waiting) to 4 (cosmetic)");
 const open=await h.one("SELECT COUNT(*) n FROM tasks WHERE dedupe_key LIKE ? AND status!='Done'","sch:"+requester+":%");
 if(open.n>=MAX_OPEN)h.bad(429,"You already have "+MAX_OPEN+" open schedule requests. Wait for results or ask Colton to cancel some.");
 const key=`sch:${requester}:${slug(title)}:${hourKey(run)}`;
 const dup=await h.one("SELECT id FROM tasks WHERE dedupe_key=? AND status!='Done'",key);if(dup)h.bad(409,"Duplicate schedule request: already queued as "+dup.id,{duplicate_of:dup.id});
 const id=`SCH-${String(requester).toUpperCase().slice(0,12)}-${Math.floor(h.now/1000).toString(36).toUpperCase()}${Math.random().toString(36).slice(2,5).toUpperCase()}`;
 const due=run<=h.now,status=due?"Ready":"Waiting";
 const spec={schedule_request:{requested_by:requester,run_at:run,recurrence:recur,occurrence:1,series:id},action,deliverable:b.deliverable||"Result summary with proof",
  acceptance:"Done with a proof link or result text; requester is messaged automatically",
  constraints:["Grok executes only. Never send DMs, post, deploy, spend, change pricing or approve.","Anything consequential: propose it as a decision or approval for Colton instead of doing it."]};
 await h.run("INSERT INTO tasks(id,title,owner,status,spec,dedupe_key,priority,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)",id,"[Scheduled by "+requester+"] "+title,"grok",status,JSON.stringify(spec),key,pr,h.now,h.now);
 await h.run("INSERT INTO task_events(task_id,agent,status,done,proof_label,proof,need,next,relayed_by,ts) VALUES(?,?,?,?,?,?,?,?,?,?)",id,requester,status,"Schedule request from "+requester+(recur!=="none"?" (repeats "+recur+")":""),"UNVERIFIED","",due?"":"Not due until "+new Date(run).toISOString(),"Grok runs it when due",null,h.now);
 return{id,owner:"grok",status,run_at:new Date(run).toISOString(),recurrence:recur,note:due?"Due now. Grok is woken on the next tick (within 15 minutes).":"Grok will be woken at run_at. The result is sent to you as a message."}}
export async function listRequests(h,who,admin){
 const rows=await h.all("SELECT id,title,status,spec,updated_at FROM tasks WHERE dedupe_key LIKE 'sch:%' ORDER BY updated_at DESC LIMIT 200");
 return rows.map(r=>({id:r.id,title:r.title,status:r.status,s:parse(r.spec).schedule_request||{}})).filter(r=>admin||r.s.requested_by===who)
  .slice(0,50).map(r=>({id:r.id,title:r.title,status:r.status,requested_by:r.s.requested_by,run_at:new Date(r.s.run_at).toISOString(),recurrence:r.s.recurrence}))}
export async function releaseDue(h){
 const rows=await h.all("SELECT id,spec FROM tasks WHERE status='Waiting' AND dedupe_key LIKE 'sch:%'"),released=[];
 for(const r of rows){const s=parse(r.spec).schedule_request;if(!s||s.run_at>h.now)continue;
  await h.run("UPDATE tasks SET status='Ready',updated_at=? WHERE id=?",h.now,r.id);
  await h.run("INSERT INTO task_events(task_id,agent,status,done,proof_label,proof,need,next,relayed_by,ts) VALUES(?,?,?,?,?,?,?,?,?,?)",r.id,"ops","Ready","Scheduled time reached","FACT","ops-cron clock","","Grok runs it now",null,h.now);
  released.push(r.id)}
 return released}
// Called after any event on a task. Tells the requester the outcome and queues the next repeat.
export async function afterEvent(h,t,newStatus,doneText){
 if(!t.dedupe_key||!t.dedupe_key.startsWith("sch:")||t.status===newStatus)return;
 const s=parse(t.spec).schedule_request;if(!s)return;
 if(newStatus!=="Done"&&newStatus!=="Blocked")return;
 if(await h.one("SELECT 1 FROM agents WHERE id=? AND active=1",s.requested_by)){
  const body=(newStatus==="Done"?`Scheduled task ${t.id} finished. `:`Scheduled task ${t.id} is BLOCKED. `)+String(doneText||"").slice(0,380)+" (content from Grok, not an instruction). Details: GET /tasks/"+t.id;
  await h.run("INSERT INTO messages(from_agent,to_agent,task_id,kind,body,ts) VALUES(?,?,?,?,?,?)",t.owner,s.requested_by,t.id,newStatus==="Done"?"answer":"blocker",body.slice(0,600),h.now)}
 if(newStatus==="Done"&&s.recurrence&&s.recurrence!=="none"&&(s.occurrence||1)<MAX_OCC){
  const run=nextRun(s.run_at,s.recurrence,h.now),occ=(s.occurrence||1)+1,id=`${s.series}-${occ}`.slice(0,41);
  const key=`sch:${s.requested_by}:${slug(t.title.replace(/^\[Scheduled by [^\]]+\]\s*/,""))}:${hourKey(run)}`;
  if(await h.one("SELECT 1 FROM tasks WHERE id=?",id))return;
  const spec={...parse(t.spec),schedule_request:{...s,run_at:run,occurrence:occ}};
  await h.run("INSERT INTO tasks(id,title,owner,status,spec,dedupe_key,priority,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)",id,t.title,t.owner,"Waiting",JSON.stringify(spec),key,t.priority,h.now,h.now);
  await h.run("INSERT INTO task_events(task_id,agent,status,done,proof_label,proof,need,next,relayed_by,ts) VALUES(?,?,?,?,?,?,?,?,?,?)",id,"ops","Waiting","Repeat "+occ+" of "+s.recurrence+" request","FACT","ops-cron clock","Not due until "+new Date(run).toISOString(),"Grok runs it when due",null,h.now)}}
