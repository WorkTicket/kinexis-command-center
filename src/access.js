// Verifies a Cloudflare Access login (JWT) so a stolen owner token alone cannot be used from outside your Access-protected browser.
let cache={t:0,keys:null,team:""};
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0));
async function jwks(env,nowSec,f,force){const team=env.ACCESS_TEAM_DOMAIN;
 if(!force&&cache.keys&&cache.team===team&&nowSec-cache.t<3600)return cache.keys;
 const r=await f("https://"+team+"/cdn-cgi/access/certs");const j=await r.json();cache={t:nowSec,keys:j.keys||[],team};return cache.keys}
export async function verifyAccess(req,env,nowSec,f=fetch){
 const ck=(req.headers.get("cookie")||"").match(/(?:^|;\s*)CF_Authorization=([^;]+)/),jwt=req.headers.get("cf-access-jwt-assertion")||(ck&&ck[1]);
 if(!jwt)return false;const p=jwt.split(".");if(p.length!==3)return false;
 try{const dec=s=>JSON.parse(new TextDecoder().decode(b64(s))),h=dec(p[0]),pl=dec(p[1]);
  if(h.alg!=="RS256")return false;
  if(!(Array.isArray(pl.aud)?pl.aud:[pl.aud]).includes(env.ACCESS_AUD))return false;
  if(pl.iss!=="https://"+env.ACCESS_TEAM_DOMAIN||!(pl.exp>nowSec))return false;
  let k=(await jwks(env,nowSec,f)).find(x=>x.kid===h.kid);if(!k)k=(await jwks(env,nowSec,f,true)).find(x=>x.kid===h.kid);if(!k)return false;
  const key=await crypto.subtle.importKey("jwk",k,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,b64(p[2]),new TextEncoder().encode(p[0]+"."+p[1]))}catch{return false}}
