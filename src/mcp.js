// Streamable HTTP MCP gateway for Grok Bot → Ops API.
// Auth: same employee Bearer token as Ops (connector secrets — never in chat).
// Tools dispatch in-process (no Worker self-HTTP) so Cloudflare 522 cannot break tools.
// $0 model APIs. No owner/* tokens.

const PROTOCOL="2025-03-26";
const SERVER={name:"kinexis-ops-mcp",version:"1.0.0"};

const TOOLS=[
  {name:"ops_sync",description:"ONE Ops call per run. Optional body: since, updates[], messages[], acks[], progress[], run. Returns queue + do_next. Prefer this over separate tools.",
   inputSchema:{type:"object",properties:{
     since:{type:"integer"},
     updates:{type:"array",items:{type:"object"}},
     messages:{type:"array",items:{type:"object"}},
     acks:{type:"array",items:{type:"string"}},
     progress:{type:"array",items:{type:"object"}},
     run:{type:"object"}
   }}},
  {name:"ops_queue",description:"Read your open tasks, handoffs, approvals, messages. Pass since to poll.",
   inputSchema:{type:"object",properties:{since:{type:"integer"}}}},
  {name:"ops_packet",description:"Full brief for one task (goal, acceptance, facts, constraints).",
   inputSchema:{type:"object",required:["task_id"],properties:{task_id:{type:"string"}}}},
  {name:"ops_facts",description:"Business facts agents must not contradict. Optional tag filter.",
   inputSchema:{type:"object",properties:{tag:{type:"string"}}}},
  {name:"ops_me",description:"Confirm your employee identity and scopes.",
   inputSchema:{type:"object",properties:{}}},
  {name:"ops_propose_decision",description:"Open a consequential decision for independent review (consensus). Does not approve anything.",
   inputSchema:{type:"object",required:["question","proposal"],properties:{
     question:{type:"string"},proposal:{type:"string"},
     kind:{type:"string",description:"research|seo_recommendation|sales_strategy|architecture|spend|deploy|pricing|policy"},
     evidence_source:{type:"string"}
   }}},
  {name:"ops_decision_packet",description:"Blind-safe decision brief for independent assessment. While collecting, peer stances stay hidden.",
   inputSchema:{type:"object",required:["decision_id"],properties:{decision_id:{type:"string"}}}},
  {name:"ops_assess_decision",description:"Submit YOUR independent assessment only. Do not ask to see other agents' stances first. stance: support|oppose|abstain.",
   inputSchema:{type:"object",required:["decision_id","stance","rationale"],properties:{
     decision_id:{type:"string"},
     stance:{type:"string",enum:["support","oppose","abstain"]},
     rationale:{type:"string"},
     material_objection:{type:"boolean"}
   }}}
];

function jrpc(id,result){return{jsonrpc:"2.0",id,result}}
function jerr(id,code,message){return{jsonrpc:"2.0",id,error:{code,message}}}
function json(body,status=200,extra={}){
  return new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json",...extra}})
}
function bearer(req){
  const m=(req.headers.get("authorization")||"").match(/^Bearer (kx_[a-f0-9]{64})$/);
  return m?m[1]:null;
}
function toolText(obj){
  return{content:[{type:"text",text:typeof obj==="string"?obj:JSON.stringify(obj,null,2)}],isError:false}
}
function toolErr(msg){
  return{content:[{type:"text",text:msg}],isError:true}
}

async function opsCall(ctx,method,path,body){
  if(typeof ctx.dispatch!=="function")return{status:500,data:{error:"MCP dispatch not configured"}};
  const headers={"authorization":"Bearer "+ctx.token,"accept":"application/json"};
  if(body!==undefined){headers["content-type"]="application/json";headers["idempotency-key"]=crypto.randomUUID()}
  const r=await ctx.dispatch(new Request(ctx.origin+path,{method,headers,body:body!==undefined?JSON.stringify(body):undefined}));
  let data=null;const text=await r.text();
  try{data=text?JSON.parse(text):null}catch{data={raw:text}}
  return{status:r.status,data}
}

async function callTool(name,args,ctx){
  const a=args&&typeof args==="object"?args:{};
  if(name==="ops_me"){
    const r=await opsCall(ctx,"GET","/me");
    return r.status===200?toolText(r.data):toolErr("ops_me failed: "+r.status+" "+JSON.stringify(r.data));
  }
  if(name==="ops_queue"){
    const q=a.since!=null?"?since="+encodeURIComponent(a.since):"";
    const r=await opsCall(ctx,"GET","/queue"+q);
    return r.status===200?toolText(r.data):toolErr("ops_queue failed: "+r.status+" "+JSON.stringify(r.data));
  }
  if(name==="ops_packet"){
    if(!a.task_id)return toolErr("task_id required");
    const r=await opsCall(ctx,"GET","/tasks/"+encodeURIComponent(String(a.task_id).toUpperCase())+"/packet");
    return r.status===200?toolText(r.data):toolErr("ops_packet failed: "+r.status+" "+JSON.stringify(r.data));
  }
  if(name==="ops_facts"){
    const q=a.tag?"?tag="+encodeURIComponent(a.tag):"";
    const r=await opsCall(ctx,"GET","/facts"+q);
    return r.status===200?toolText(r.data):toolErr("ops_facts failed: "+r.status+" "+JSON.stringify(r.data));
  }
  if(name==="ops_sync"){
    const body={};
    for(const k of["since","updates","messages","acks","progress","run"])if(a[k]!==undefined)body[k]=a[k];
    const r=await opsCall(ctx,"POST","/sync",body);
    return r.status===200?toolText(r.data):toolErr("ops_sync failed: "+r.status+" "+JSON.stringify(r.data));
  }
  if(name==="ops_propose_decision"){
    const body={question:a.question,proposal:a.proposal,kind:a.kind||"research"};
    if(a.evidence_source)body.evidence=[{source:a.evidence_source,quality:"medium"}];
    const r=await opsCall(ctx,"POST","/decisions",body);
    return r.status===201||r.status===200?toolText(r.data):toolErr("ops_propose_decision failed: "+r.status+" "+JSON.stringify(r.data));
  }
  if(name==="ops_decision_packet"){
    if(!a.decision_id)return toolErr("decision_id required");
    const r=await opsCall(ctx,"GET","/decisions/"+encodeURIComponent(a.decision_id)+"/packet");
    return r.status===200?toolText(r.data):toolErr("ops_decision_packet failed: "+r.status+" "+JSON.stringify(r.data));
  }
  if(name==="ops_assess_decision"){
    if(!a.decision_id||!a.stance||!a.rationale)return toolErr("decision_id, stance, rationale required");
    const body={stance:a.stance,rationale:a.rationale};
    if(a.material_objection)body.material_objection=true;
    const r=await opsCall(ctx,"POST","/decisions/"+encodeURIComponent(a.decision_id)+"/assessments",body);
    return r.status===201||r.status===200?toolText(r.data):toolErr("ops_assess_decision failed: "+r.status+" "+JSON.stringify(r.data));
  }
  return toolErr("Unknown tool: "+name);
}

async function dispatchMessage(msg,ctx){
  if(!msg||msg.jsonrpc!=="2.0")return jerr(msg?.id??null,-32600,"Invalid Request");
  const{id,method,params}=msg;
  if(method==="initialize"){
    return jrpc(id,{
      protocolVersion:PROTOCOL,
      capabilities:{tools:{}},
      serverInfo:SERVER,
      instructions:"You are the Grok Ops employee for Kinexis Command Center. Use ops_sync every run. Never DM, deploy, spend, or approve. Never put tokens in tool args. Follow do_next. Proof labels: FACT needs proof."
    });
  }
  if(method==="notifications/initialized"||method==="notifications/cancelled")return null;
  if(method==="ping")return jrpc(id,{});
  if(method==="tools/list")return jrpc(id,{tools:TOOLS});
  if(method==="tools/call"){
    try{return jrpc(id,await callTool(params?.name,params?.arguments||{},ctx))}
    catch(e){return jrpc(id,toolErr(String(e.message||e)))}
  }
  if(id===undefined||id===null)return null;
  return jerr(id,-32601,"Method not found: "+method);
}

/** @returns {Promise<Response|null>} */
export async function handleMcp(req,env,opt={}){
  const url=new URL(req.url);
  if(url.pathname!=="/mcp")return null;

  if(req.method==="OPTIONS"){
    return new Response(null,{status:204,headers:{
      "access-control-allow-origin":"*",
      "access-control-allow-methods":"POST, GET, DELETE, OPTIONS",
      "access-control-allow-headers":"authorization, content-type, accept, mcp-session-id",
      "access-control-max-age":"86400"
    }});
  }
  if(req.method==="GET")return json({error:"SSE not offered. Use HTTP POST JSON-RPC (Streamable HTTP)."},405);
  if(req.method==="DELETE")return new Response(null,{status:204});
  if(req.method!=="POST")return json({error:"Method not allowed"},405);

  const token=bearer(req);
  if(!token)return json({error:"Missing or invalid Authorization Bearer employee token (kx_…)"},401);

  let body;
  try{body=await req.json()}catch{return json({error:"Body must be JSON-RPC"},400)}

  const ctx={origin:url.origin,token,dispatch:opt.dispatch};
  const session=crypto.randomUUID().replace(/-/g,"");
  const hdr={"mcp-session-id":session,"access-control-allow-origin":"*"};

  const reply=async(msg)=>{
    const out=await dispatchMessage(msg,ctx);
    if(out===null)return new Response(null,{status:202,headers:hdr});
    return json(out,200,hdr);
  };
  if(Array.isArray(body)){
    const outs=[];
    for(const m of body){const o=await dispatchMessage(m,ctx);if(o)outs.push(o)}
    if(!outs.length)return new Response(null,{status:202,headers:hdr});
    return json(outs.length===1?outs[0]:outs,200,hdr);
  }
  return reply(body);
}

export async function tickGrokBotWebhook(env,opt={}){
  const hook=env.GROK_BOT_WEBHOOK_URL,key=env.GROK_BOT_WEBHOOK_KEY;
  if(!hook||!key)return{skipped:true,reason:"GROK_BOT_WEBHOOK_URL/KEY not set"};
  const body=JSON.stringify({
    source:"kinexis-ops",
    event:opt.event||"ops.tick",
    additional_monthly_cost_usd:0,
    instruction:opt.instruction||"Run the Kinexis Ops sync skill now. Call ops_sync with {}. Follow do_next top to bottom. Update assigned tasks with proof_label UNVERIFIED unless you have FACT proof. Never DM, deploy, spend, or approve. If blocked, report need clearly."
  });
  const r=await (opt.fetch||fetch)(hook,{
    method:"POST",
    headers:{"content-type":"application/json","authorization":"Bearer "+key},
    body
  });
  return{skipped:false,status:r.status,ok:r.status===200};
}
