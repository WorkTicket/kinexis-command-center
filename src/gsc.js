// Read-only Search Console sync. Runs on a daily Cron Trigger. Needs three Worker secrets (see DEPLOY_CHECKLIST.md); without them it does nothing.
// Uses finalized data only, ending 3 days ago. Writes the same metric snapshots agents can post by hand.
const DAY=864e5,day=ms=>new Date(ms).toISOString().slice(0,10);
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const enc=o=>b64u(new TextEncoder().encode(JSON.stringify(o)));
async function accessToken(env,nowMs,f){
 const pem=env.GSC_SA_KEY.replace(/\\n/g,"\n").replace(/-----[^-]+-----/g,"").replace(/\s+/g,"");
 const key=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const iat=Math.floor(nowMs/1000),head=enc({alg:"RS256",typ:"JWT"}),body=enc({iss:env.GSC_SA_EMAIL,scope:"https://www.googleapis.com/auth/webmasters.readonly",aud:"https://oauth2.googleapis.com/token",iat,exp:iat+3600});
 const sig=b64u(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(head+"."+body)));
 const r=await f("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:"grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion="+head+"."+body+"."+sig});
 const j=await r.json();if(!j.access_token)throw new Error("Google token request failed");return j.access_token}
async function query(env,tok,start,end,f){
 const r=await f("https://searchconsole.googleapis.com/webmasters/v3/sites/"+encodeURIComponent(env.GSC_SITE)+"/searchAnalytics/query",{method:"POST",headers:{authorization:"Bearer "+tok,"content-type":"application/json"},body:JSON.stringify({startDate:start,endDate:end,type:"web",dataState:"final"})});
 if(!r.ok)throw new Error("Search Console query failed: "+r.status);const j=await r.json(),x=(j.rows&&j.rows[0])||{};return{clicks:x.clicks||0,impressions:x.impressions||0,position:x.position||0}}
export async function syncGsc(env,nowMs=Date.now(),f=fetch){
 if(!env.GSC_SA_EMAIL||!env.GSC_SA_KEY||!env.GSC_SITE)return{skipped:"Search Console secrets are not set"};
 const end=day(nowMs-3*DAY),s28=day(nowMs-30*DAY),s7=day(nowMs-9*DAY),tok=await accessToken(env,nowMs,f);
 const [a,b,daily]=[await query(env,tok,s28,end,f),await query(env,tok,s7,end,f),await query(env,tok,end,end,f)];
 const rows=[["gsc_clicks_28d",a.clicks,"clicks",s28],["gsc_impressions_28d",a.impressions,"impressions",s28],["gsc_position_28d",Math.round(a.position*10)/10,"avg position",s28],["gsc_impressions_7d",b.impressions,"impressions",s7],["gsc_clicks",daily.clicks,"clicks",end]];
 let added=0;for(const[name,value,unit,start]of rows){
  if(await env.DB.prepare("SELECT 1 x FROM metrics WHERE name=? AND period_end=? AND period_start=?").bind(name,end,start).first())continue;
  await env.DB.prepare("INSERT INTO metrics(name,value,unit,period_start,period_end,source,proof,by,ts) VALUES(?,?,?,?,?,?,?,?,?)").bind(name,value,unit,start,end,"Search Console API","Search Console API, dataState final, type web","system",nowMs).run();added++}
 return{added,period_end:end,daily_clicks:daily.clicks}}
