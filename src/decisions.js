// Multi-agent consensus engine. Deterministic gates; AI never counts votes or assigns risk.
// Conflict rounds (MAX_ROUNDS=3 elsewhere) are separate from consensus revision rounds (max 2).

export const RISK=["L0","L1","L2","L3","L4"];
export const STANCES=["support","oppose","abstain","revise"];
export const DEC_STATUS=["proposed","collecting","revealed","accepted","revise","escalated","blocked","implemented"];
export const MAX_REVISION=2;
export const WEIGHTS_V1={evidence:0.30,impact:0.25,alignment:0.15,risk:0.15,cost:0.10,feasibility:0.05,version:"weights-v1"};
export const FAMILIES=["openai","anthropic","xai","cursor","human","unknown"];

// Server-side minimum risk from decision kind. Proposer cannot downgrade below this.
const KIND_FLOOR={
  routine:0,crm_update:0,metric_import:0,
  content_draft:1,research:1,
  seo_recommendation:2,sales_strategy:2,marketing:2,
  rebrand:3,architecture:3,major_marketing:3,
  spend:4,deploy:4,pricing:4,policy:4,security:4
};

export function riskIndex(level){const i=RISK.indexOf(level);return i<0?-1:i}
export function floorForKind(kind){const k=String(kind||"").toLowerCase().replace(/\s+/g,"_");return KIND_FLOOR[k]??1}
export function resolveRisk(kind,suggested){
  const floor=floorForKind(kind),want=riskIndex(suggested);
  const idx=Math.max(floor,want<0?floor:want);
  return RISK[idx];
}

export function scoreAssessment(a){
  // Evidence-weighted score is advisory only; never overrides policy failures.
  const w=WEIGHTS_V1;
  const n=x=>{const v=Number(x);return Number.isFinite(v)?Math.max(0,Math.min(1,v)):0.5};
  return w.evidence*n(a.evidence_quality)+w.impact*n(a.expected_impact)+w.alignment*n(a.strategic_alignment)
    +w.risk*n(a.risk_compliance)+w.cost*n(a.cost_efficiency)+w.feasibility*n(a.feasibility);
}

export function evaluateConsensus({risk,assessments,evidence,policyOk,materialObjections,revisionRound}){
  const level=riskIndex(risk);
  const revealed=assessments.filter(a=>a.revealed);
  const support=revealed.filter(a=>a.stance==="support");
  const families=new Set(support.map(a=>a.model_family).filter(f=>f&&f!=="unknown"));
  const hasEvidence=evidence.some(e=>e.verified||e.quality==="high"||e.quality==="medium");
  const missingEvidence=!evidence.length||evidence.every(e=>e.quality==="unavailable");
  const objections=materialObjections||revealed.filter(a=>a.material_objection).length;

  if(!policyOk)return{status:"blocked",reason:"Failed mandatory policy, security or technical gate",weights:WEIGHTS_V1};
  if(missingEvidence&&level>=2)return{status:"blocked",reason:"Missing evidence blocks this decision",weights:WEIGHTS_V1};
  if(level>=2&&objections>0)return{status:revisionRound>=MAX_REVISION?"escalated":"revise",reason:"Unresolved material objection",weights:WEIGHTS_V1};

  if(level<=0)return{status:"accepted",reason:"L0 deterministic validation",weights:WEIGHTS_V1};
  if(level===1){
    if(support.length>=1)return{status:"accepted",reason:"L1 one qualified assessment",weights:WEIGHTS_V1};
    return{status:"collecting",reason:"Need one supporting assessment",weights:WEIGHTS_V1};
  }
  if(level===2){
    if(support.length>=2&&families.size>=2)return{status:"accepted",reason:"L2 two independent supporting assessments",weights:WEIGHTS_V1};
    if(support.length>=2&&families.size<2)return{status:"blocked",reason:"Same model family cannot satisfy cross-family independence alone",weights:WEIGHTS_V1};
    return{status:"collecting",reason:"Need two independent supporting assessments",weights:WEIGHTS_V1};
  }
  if(level===3){
    if(revealed.length<3)return{status:"collecting",reason:"L3 needs three assessments",weights:WEIGHTS_V1};
    if(support.length>=2&&hasEvidence&&objections===0&&families.size>=2)
      return{status:"accepted",reason:"L3 two-of-three with evidence and no material objections",weights:WEIGHTS_V1};
    if(support.length>=2&&families.size<2)return{status:"blocked",reason:"Cross-family independence not met",weights:WEIGHTS_V1};
    if(objections>0)return{status:revisionRound>=MAX_REVISION?"escalated":"revise",reason:"Material objection unresolved",weights:WEIGHTS_V1};
    return{status:"blocked",reason:"L3 requirements not met",weights:WEIGHTS_V1};
  }
  // L4
  if(revealed.length<3||support.length<3)return{status:"collecting",reason:"L4 needs three supporting assessments",weights:WEIGHTS_V1};
  if(families.size<2)return{status:"blocked",reason:"L4 requires cross-family independence",weights:WEIGHTS_V1};
  if(objections>0)return{status:revisionRound>=MAX_REVISION?"escalated":"revise",reason:"Material objection unresolved",weights:WEIGHTS_V1};
  return{status:"needs_owner_approval",reason:"L4 met review bar; owner approval and verification still required",weights:WEIGHTS_V1};
}

export function createDecisionHandlers(ctx){
  const{bad,need,isAdmin,one,all,run,P,rid,agentExists}=ctx;

  async function profile(c,id){
    return await one(c,"SELECT * FROM agent_profiles WHERE agent_id=?",id)||{agent_id:id,model_family:"unknown",integration_mode:"unverified"};
  }

  async function getDec(c,id){
    return(await one(c,"SELECT * FROM decisions WHERE id=?",id))||bad(404,"Decision not found");
  }

  async function event(c,id,kind,detail){
    await run(c,"INSERT INTO decision_events(decision_id,kind,detail,by,ts) VALUES(?,?,?,?,?)",id,kind,detail||"",c.a.id,c.now);
  }

  async function propose(c){
    need(c,"tasks:write");
    const b=c.body;
    if(!b.question||!b.proposal)bad(400,"question and proposal are required");
    const risk=resolveRisk(b.kind||b.category,b.risk_level||b.risk);
    if(b.risk_level&&riskIndex(b.risk_level)>=0&&riskIndex(risk)>riskIndex(b.risk_level))
      {/* proposer tried to understate risk; server raised it */}
    const id=/^D-[A-Z0-9-]{2,30}$/.test(b.id||"")?b.id:rid("D-");
    if(await one(c,"SELECT 1 FROM decisions WHERE id=?",id))bad(409,"Decision exists");
    const challenger=b.challenger_id||null;
    if(challenger&&!await agentExists(c,challenger))bad(400,"Unknown challenger: "+challenger);
    await c.db.batch([
      P(c,"INSERT INTO decisions(id,question,proposal,kind,risk_level,status,version,proposed_by,objective,alternatives,cost,expected_impact,evidence_summary,challenger_id,revision_round,task_id,ts,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        id,b.question,b.proposal,b.kind||b.category||"research",risk,"collecting",1,c.a.id,b.objective||"",b.alternatives||"",b.cost||"",b.expected_impact||"",b.evidence_summary||"",challenger,0,b.task_id||null,c.now,c.now),
      P(c,"INSERT INTO decision_events(decision_id,kind,detail,by,ts) VALUES(?,?,?,?,?)",id,"proposed",`risk=${risk}`,c.a.id,c.now)
    ]);
    if(Array.isArray(b.evidence)){
      for(const e of b.evidence.slice(0,20)){
        if(!e||!e.source)continue;
        await run(c,"INSERT INTO decision_evidence(decision_id,decision_version,source,url,verified,quality,by,ts) VALUES(?,?,?,?,?,?,?,?)",
          id,1,e.source,e.url||null,e.verified?1:0,e.quality||"medium",c.a.id,c.now);
      }
    }
    return[{id,risk_level:risk,status:"collecting",version:1,note:"Reviewers cannot see other assessments until reveal/evaluate."},201];
  }

  async function list(c){
    need(c,"read");
    const st=c.url.searchParams.get("status");
    const rows=await all(c,st?"SELECT * FROM decisions WHERE status=? ORDER BY updated_at DESC LIMIT 50":"SELECT * FROM decisions ORDER BY updated_at DESC LIMIT 50",...(st?[st]:[]));
    return[rows];
  }

  async function packet(c){
    need(c,"read");
    const d=await getDec(c,c.params.id);
    const evidence=await all(c,"SELECT id,source,url,verified,quality,by,ts FROM decision_evidence WHERE decision_id=? AND decision_version=? ORDER BY id",d.id,d.version);
    let events=await all(c,"SELECT kind,detail,by,ts FROM decision_events WHERE decision_id=? ORDER BY id DESC LIMIT 40",d.id);
    let assessments;
    const mine=await all(c,"SELECT id,agent,model_family,stance,rationale,evidence,alternatives,objections,material_objection,confidence,revealed,provenance,relayed_by,ts FROM decision_assessments WHERE decision_id=? AND decision_version=? ORDER BY id",d.id,d.version);
    const collecting=d.status==="collecting";
    // Hide peer assessments and stance-bearing events while collecting (including owner — use evaluate/reveal to open)
    if(collecting&&!isAdmin(c)){
      assessments=mine.filter(a=>a.agent===c.a.id);
      events=events.map(e=>e.kind==="assessment"?{...e,detail:"[blind until reveal]"}:e);
    }else if(collecting&&isAdmin(c)){
      // Owner may see that assessments exist but not their content until reveal (prevents coaching reviewers)
      assessments=mine.map(a=>({agent:a.agent,submitted:true,ts:a.ts,note:"Blind: content hidden until reveal/evaluate"}));
      events=events.map(e=>e.kind==="assessment"?{...e,detail:"[blind until reveal]"}:e);
    }else assessments=mine;
    return[{decision:d,evidence,assessments,events,weights:WEIGHTS_V1,rules:{max_revision:MAX_REVISION,blind_while_collecting:true,self_review_forbidden_at:"L2+"}}];
  }

  async function addEvidence(c){
    need(c,"tasks:write");
    const d=await getDec(c,c.params.id);
    if(["accepted","implemented"].includes(d.status))bad(409,"Decision already "+d.status);
    const b=c.body;if(!b.source)bad(400,"source is required");
    await run(c,"INSERT INTO decision_evidence(decision_id,decision_version,source,url,verified,quality,by,ts) VALUES(?,?,?,?,?,?,?,?)",
      d.id,d.version,b.source,b.url||null,b.verified?1:0,b.quality||"medium",c.a.id,c.now);
    await event(c,d.id,"evidence_added",b.source);
    return[{ok:true}];
  }

  async function assess(c){
    need(c,"tasks:write");
    const d=await getDec(c,c.params.id);
    if(!["collecting","revise"].includes(d.status))bad(409,"Assessments closed for status "+d.status);
    // Proposer cannot self-review consequential decisions (L2+)
    if(riskIndex(d.risk_level)>=2&&d.proposed_by===c.a.id&&!isAdmin(c))
      bad(403,"Proposer cannot assess their own L2+ decision. Independent review required.");
    const b=c.body;
    if(!STANCES.includes(b.stance))bad(400,"stance must be "+STANCES.join(", "));
    if(!b.rationale||String(b.rationale).trim().length<20)bad(400,"rationale must explain the judgment (20+ chars)");
    const prof=await profile(c,c.a.id);
    // Model family comes only from owner-managed profile — agents cannot spoof independence
    if(b.model_family&&b.model_family!==prof.model_family&&!isAdmin(c))
      bad(403,"Cannot override model_family on assessment. Ask the owner to update your agent profile.");
    const family=prof.model_family||"unknown";
    const dup=await one(c,"SELECT id FROM decision_assessments WHERE decision_id=? AND decision_version=? AND agent=?",d.id,d.version,c.a.id);
    if(dup)bad(409,"Duplicate assessment: you already submitted for this version");
    if(b.see_others)bad(403,"Blind review: cannot view other assessments before submitting");
    let provenance=b.relayed_by?"relay":(b.provenance||"direct");
    if(provenance==="unverified"&&b.stance==="support")provenance="unverified";
    if(provenance==="relay"&&!b.relayed_by)bad(400,"relayed_by required for relay provenance");
    // Only owner may claim direct provenance for another agent via relay import path
    if(b.as_agent)bad(403,"Cannot submit assessments as another agent");
    try{
      await run(c,"INSERT INTO decision_assessments(decision_id,decision_version,agent,model_family,stance,rationale,evidence,alternatives,objections,material_objection,confidence,evidence_quality,expected_impact,strategic_alignment,risk_compliance,cost_efficiency,feasibility,revealed,provenance,relayed_by,ts) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        d.id,d.version,c.a.id,family,b.stance,b.rationale,b.evidence||"",b.alternatives||"",b.objections||"",b.material_objection?1:0,b.confidence||"",
        b.evidence_quality??null,b.expected_impact??null,b.strategic_alignment??null,b.risk_compliance??null,b.cost_efficiency??null,b.feasibility??null,
        0,provenance,b.relayed_by||null,c.now);
    }catch(e){if(/UNIQUE|unique|constraint/i.test(String(e.message||e)))bad(409,"Duplicate assessment: you already submitted for this version");throw e}
    await event(c,d.id,"assessment",c.a.id+" submitted"); // no stance leak while blind
    if(d.status==="revise")await run(c,"UPDATE decisions SET status='collecting',updated_at=? WHERE id=?",c.now,d.id);
    return[{ok:true,blind:true,model_family:family,note:"Assessment recorded. Peers remain hidden until evaluate/reveal."},201];
  }

  async function reveal(c){
    if(!isAdmin(c)&&!(await one(c,"SELECT 1 FROM decision_assessments WHERE decision_id=? AND decision_version=? AND agent=?",c.params.id,(await getDec(c,c.params.id)).version,c.a.id)))
      bad(403,"Only participants or owner can reveal after assessments exist");
    const d=await getDec(c,c.params.id);
    await run(c,"UPDATE decision_assessments SET revealed=1 WHERE decision_id=? AND decision_version=?",d.id,d.version);
    await run(c,"UPDATE decisions SET status='revealed',updated_at=? WHERE id=? AND status='collecting'",c.now,d.id);
    await event(c,d.id,"revealed","");
    return[{revealed:true}];
  }

  async function evaluate(c){
    need(c,"tasks:write");
    const d=await getDec(c,c.params.id);
    await run(c,"UPDATE decision_assessments SET revealed=1 WHERE decision_id=? AND decision_version=?",d.id,d.version);
    const assessments=await all(c,"SELECT * FROM decision_assessments WHERE decision_id=? AND decision_version=?",d.id,d.version);
    const evidence=await all(c,"SELECT * FROM decision_evidence WHERE decision_id=? AND decision_version=?",d.id,d.version);
    // Consequential kinds require owner-attested policy_ok; agents cannot self-certify policy
    const needsOwnerPolicy=["spend","deploy","pricing","policy","security","architecture","rebrand"].includes(d.kind);
    let policyOk=true;
    if(needsOwnerPolicy||riskIndex(d.risk_level)>=3){
      if(!isAdmin(c))bad(403,"Owner must evaluate L3+/policy-sensitive decisions (policy_ok cannot be self-attested by agents)");
      policyOk=c.body.policy_ok===true;
    }else if(isAdmin(c))policyOk=c.body.policy_ok!==false&&c.body.policy_ok!==0;
    else policyOk=c.body.policy_ok!==false; // L0–L2 operational evaluate allowed; still blocked by missing evidence/objections
    // Fabricated/unavailable agents: assessments with provenance unverified do not count as support for independence
    const usable=assessments.map(a=>({...a,revealed:1,stance:(a.provenance==="unverified"&&a.stance==="support")?"abstain":a.stance}));
    const result=evaluateConsensus({
      risk:d.risk_level,
      assessments:usable,
      evidence,
      policyOk,
      materialObjections:usable.filter(a=>a.material_objection).length,
      revisionRound:d.revision_round
    });
    let status=result.status;
    let approval_id=d.approval_id;
    if(status==="needs_owner_approval"){
      // Link existing approvals API rather than a second system
      const appr=rid("A");
      await run(c,"INSERT INTO approvals(id,type,target,command,status,requested_by,ts) VALUES(?,?,?,?,?,?,?)",
        appr,"decision",d.id,"consensus:"+d.risk_level,"pending",c.a.id,c.now);
      approval_id=appr;
      status="needs_owner_approval";
    }
    await run(c,"UPDATE decisions SET status=?,blocked_reason=?,approval_id=?,updated_at=? WHERE id=?",
      status==="needs_owner_approval"?status:status,result.reason,approval_id,c.now,d.id);
    await event(c,d.id,"evaluated",`${status}: ${result.reason}`);
    const scores=usable.map(a=>({agent:a.agent,stance:a.stance,model_family:a.model_family,advisory_score:scoreAssessment(a)}));
    return[{id:d.id,status,reason:result.reason,weights:result.weights,scores,approval_id,note:"Advisory scores never override policy failures or missing evidence."}];
  }

  async function revise(c){
    need(c,"tasks:write");
    const d=await getDec(c,c.params.id);
    if(!["revise","blocked","revealed","collecting"].includes(d.status)&&!isAdmin(c))bad(409,"Cannot revise from status "+d.status);
    if(d.revision_round>=MAX_REVISION)bad(409,"Maximum "+MAX_REVISION+" revision rounds reached; escalate to owner");
    const b=c.body;
    if(!b.proposal&&!b.question)bad(400,"Provide an updated proposal or question");
    // Material change: bump version and invalidate prior assessments/approvals for this decision
    const ver=d.version+1,round=d.revision_round+1;
    const risk=b.risk_level||b.kind?resolveRisk(b.kind||d.kind,b.risk_level||d.risk_level):d.risk_level;
    if(b.risk_level&&riskIndex(resolveRisk(d.kind,b.risk_level))<riskIndex(d.risk_level)&&!isAdmin(c))
      bad(403,"Cannot downgrade risk level");
    await c.db.batch([
      P(c,"UPDATE decisions SET question=?,proposal=?,risk_level=?,status='collecting',version=?,revision_round=?,approval_id=NULL,blocked_reason=NULL,alternatives=?,cost=?,expected_impact=?,evidence_summary=?,updated_at=? WHERE id=?",
        b.question||d.question,b.proposal||d.proposal,risk,ver,round,b.alternatives??d.alternatives,b.cost??d.cost,b.expected_impact??d.expected_impact,b.evidence_summary??d.evidence_summary,c.now,d.id),
      P(c,"INSERT INTO decision_events(decision_id,kind,detail,by,ts) VALUES(?,?,?,?,?)",d.id,"revised",`v${ver} round ${round}`,c.a.id,c.now)
    ]);
    if(d.approval_id)await run(c,"UPDATE approvals SET status='denied',decided_by=?,decided_at=? WHERE id=? AND status='pending'",c.a.id,c.now,d.approval_id);
    return[{id:d.id,version:ver,revision_round:round,status:"collecting",note:"Prior assessments remain in history but apply only to their version. New blind round required."}];
  }

  async function verify(c){
    if(!isAdmin(c))bad(403,"Owner or verifier only");
    const d=await getDec(c,c.params.id);
    const b=c.body;
    if(b.policy_ok===false){
      await run(c,"UPDATE decisions SET status='blocked',blocked_reason=?,updated_at=? WHERE id=?","Verification failed: "+(b.reason||"policy"),c.now,d.id);
      await event(c,d.id,"verify_failed",b.reason||"");
      return[{id:d.id,status:"blocked"}];
    }
    // Owner approval cannot skip security — require explicit gates
    if(d.risk_level==="L4"){
      if(!b.security_ok||!b.technical_ok)bad(422,"L4 verification requires security_ok and technical_ok true");
      const ap=d.approval_id?await one(c,"SELECT * FROM approvals WHERE id=?",d.approval_id):null;
      if(!ap||ap.status!=="approved")bad(422,"L4 requires an approved decision approval first");
    }
    await run(c,"UPDATE decisions SET status='accepted',updated_at=? WHERE id=?",c.now,d.id);
    await event(c,d.id,"verified",b.note||"");
    return[{id:d.id,status:"accepted"}];
  }

  async function getOutcome(c){
    need(c,"read");
    const o=await one(c,"SELECT * FROM decision_outcomes WHERE decision_id=?",c.params.id);
    return[o||{decision_id:c.params.id,result:null,note:"No outcome recorded yet"}];
  }

  async function setOutcome(c){
    need(c,"tasks:write");
    const d=await getDec(c,c.params.id);
    const b=c.body;
    if(!["successful","unsuccessful","inconclusive","stopped"].includes(b.result))bad(400,"result must be successful, unsuccessful, inconclusive or stopped");
    if(!b.evidence)bad(422,"Outcome needs evidence");
    if(await one(c,"SELECT 1 FROM decision_outcomes WHERE decision_id=?",d.id))bad(409,"Outcome already recorded");
    await run(c,"INSERT INTO decision_outcomes(decision_id,result,evidence,metric,by,ts) VALUES(?,?,?,?,?,?)",d.id,b.result,b.evidence,b.metric||"",c.a.id,c.now);
    await run(c,"UPDATE decisions SET status='implemented',updated_at=? WHERE id=?",c.now,d.id);
    await event(c,d.id,"outcome",b.result);
    return[{id:d.id,result:b.result}];
  }

  return{propose,list,packet,addEvidence,assess,reveal,evaluate,revise,verify,getOutcome,setOutcome};
}
