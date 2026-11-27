// Parses an exported text copy of the Kinexis Agent Board into archive lines. History is stored as data; it is never shown to agents as instructions.
const ID=/^([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)\b/;
const DONE=/\b(DONE|COMPLETE|COMPLETED|CLOSED|APPROVED PER EXISTING)\b/i,OPEN=/\b(READY|WORKING|WAITING|BLOCKED|IN PROGRESS|PENDING|DRAFT|QA|AWAITING|PARTIAL|STARTED)\b/i;
export function parseBoard(text){const out=[];
 String(text).split(/\r?\n/).forEach((raw,i)=>{let line=raw.trim();if(!line)return;let tag="";
  const m=line.match(/^\[(SUPERSEDED|CLOSED)\b[^\]]*\]\s*/i);if(m){tag=m[1].toLowerCase();line=line.slice(m[0].length)}
  const parts=line.split("|").map(s=>s.trim());if(parts.length<3)return;
  const lim=Math.min(parts.length,3);let idx=0;for(;idx<lim;idx++)if(parts[idx].length<=60&&ID.test(parts[idx]))break;if(idx>=lim)return;
  out.push({line_no:i+1,ref_id:parts[idx].match(ID)[1],tag,text:line.slice(0,4000),rest:parts.filter((_,k)=>k!==idx).slice(0,6)})});
 return out}
export function openIds(entries){const last={};for(const e of entries)if(!e.tag)last[e.ref_id]=e;
 return Object.values(last).filter(e=>{const s=e.rest.join(" | ");return OPEN.test(s)&&!DONE.test(e.rest.slice(0,3).join(" "))}).map(e=>({id:e.ref_id,line_no:e.line_no,title:e.rest.find(x=>x.length>25)?.slice(0,100)||e.ref_id}))}
