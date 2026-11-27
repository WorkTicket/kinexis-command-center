// Pure mapping from the Excel CRM "Leads" tab to API leads. No network, no files. Tested without the real workbook.
export const ALIASES={id:["lead id","id"],name:["business name","name"],industry:["industry"],city:["city"],state:["state"],website_status:["website status"],website_url:["website url"],
 page_url:["facebook url","facebook page","page url"],phone:["public phone","phone"],email:["public email","email"],score:["business lead score","score"],status:["lead status","status"],source:["discovery channel"],last_post:["last post date","last post"]};
export const DEFAULT_RULES={excluded_names:["howe plumbing"],phone_only_ids:["L004"],flagged_ids:{L002:"Production score stays 90 and flagged. Do not change it."},
 dnc_ids:{},force_status:{}};
const VALID=["NEW","NEEDS_REVIEW","QUALIFIED","DM_ELIGIBLE","CONTACTED","REPLIED","INTERESTED","WON","LOST","DO_NOT_CONTACT"];
const nrm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
export function mapHeaders(headers){const map={},used=new Set();
 for(const[f,al]of Object.entries(ALIASES)){const h=headers.find(x=>al.includes(String(x).trim().toLowerCase()));if(h!==undefined){map[f]=h;used.add(h)}}
 return{map,unmapped:headers.filter(h=>!used.has(h)),missing_required:["name"].filter(f=>!map[f])}}
export function mapRows(rows,rules=DEFAULT_RULES,batch="crm"){
 const issues=[],leads=[],seen=new Set(),{map,unmapped,missing_required}=mapHeaders(Object.keys(rows[0]||{}));
 if(missing_required.length)return{leads,issues:[{level:"error",msg:"Required column not found: "+missing_required.join(", ")}],unmapped,map,stats:{}};
 const g=(r,f)=>map[f]===undefined?"":String(r[map[f]]??"").trim();
 const dnc=rules.dnc_ids||{},force=rules.force_status||{},flagged=rules.flagged_ids||{},phoneOnly=rules.phone_only_ids||[];
 rows.forEach((r,i)=>{const row=i+2,name=g(r,"name"),id=g(r,"id");const tag=id||("row "+row);
  if(!name){issues.push({level:"skip",row,msg:"No business name"});return}
  const key=nrm(name);if((rules.excluded_names||[]).map(nrm).includes(key)){issues.push({level:"skip",id:tag,msg:name+" is excluded by rule"});return}
  if(seen.has(key)){issues.push({level:"skip",id:tag,msg:"Duplicate of an earlier row: "+name});return}seen.add(key);
  const lead={name,city:g(r,"city"),state:g(r,"state"),detail:g(r,"industry"),source:"crm",import_batch:batch,flags:{}};
  if(/^L\d{3,}$/.test(id))lead.id=id;else if(id)issues.push({level:"info",id:tag,msg:"ID not in L### form; a new ID will be assigned"});
  let st=g(r,"status").toUpperCase().replace(/\s+/g,"_");if(st==="APPROVED"){st="QUALIFIED";issues.push({level:"info",id:tag,msg:"APPROVED mapped to QUALIFIED"})}
  if(!VALID.includes(st)){issues.push({level:"info",id:tag,msg:`Unknown status "${g(r,"status")}" set to NEEDS_REVIEW`});st="NEEDS_REVIEW"}
  lead.status=st;
  const sc=Number(g(r,"score"));if(g(r,"score")!==""&&Number.isFinite(sc))lead.score=sc;
  const fb=g(r,"page_url");if(fb){if(/^https:\/\//.test(fb))lead.page_url=fb;else issues.push({level:"info",id:tag,msg:"Facebook URL is not https and was dropped"})}
  if(g(r,"website_status"))lead.website_status=g(r,"website_status");if(g(r,"website_url"))lead.website_url=g(r,"website_url");
  if(g(r,"phone"))lead.phone=g(r,"phone");if(g(r,"email"))lead.email=g(r,"email");if(g(r,"last_post"))lead.last_post=g(r,"last_post");
  if(phoneOnly.includes(id)){lead.flags.phone_only=true;if(lead.email){delete lead.email;issues.push({level:"info",id:tag,msg:"Phone-only lead: its email was not imported and must never be used"})}}
  if(flagged[id]){lead.flags.flagged=flagged[id];issues.push({level:"info",id:tag,msg:flagged[id]})}
  if(dnc[id]){lead.status="DO_NOT_CONTACT";lead.flags.dnc=dnc[id];issues.push({level:"warn",id:tag,msg:"Forced DO_NOT_CONTACT from outreach authority: "+dnc[id]})}
  else if(force[id]){lead.status=force[id];issues.push({level:"warn",id:tag,msg:"Forced status "+force[id]+" (CRM override)"})}
  const ch=lead.page_url||lead.phone||lead.email;
  if(["QUALIFIED","DM_ELIGIBLE"].includes(lead.status)&&!ch)issues.push({level:"info",id:tag,msg:"QUALIFIED but no public contact channel: it will be held as NEEDS_REVIEW (known CRM data bug)"});
  leads.push(lead)});
 const stats={};leads.forEach(l=>stats[l.status]=(stats[l.status]||0)+1);
 if(leads.some(l=>!l.last_post))issues.push({level:"info",msg:"The CRM has no last-post date. Imported leads cannot be DM-queued until a Page check dates their latest post."});
 return{leads,issues,unmapped,map,stats}}
