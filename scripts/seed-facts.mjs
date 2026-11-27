// Loads business facts. Revenue stays UNVERIFIED until reconciled against actual payments.
// Inventory reports $200/month total (2 clients). Do not mark as verified without billing evidence.
// Usage: KX_TOKEN=<owner token> node scripts/seed-facts.mjs https://YOUR-WORKER
const url=process.argv[2],tok=process.env.KX_TOKEN;if(!url||!tok){console.error("Usage: KX_TOKEN=... node scripts/seed-facts.mjs https://YOUR-WORKER");process.exit(1)}
const src="SYSTEM_INVENTORY_2026-11-25";
const post=async(key,value,tags,verified,source)=> {
  const r=await fetch(url+"/facts",{method:"POST",headers:{authorization:"Bearer "+tok,"content-type":"application/json"},body:JSON.stringify({key,value,source,verified:!!verified,tags:tags.split(",")})});
  console.log(r.ok?"ok  ":"FAIL",key,verified?"(verified)":"(unverified)");
};
// Revenue: reported baseline $200 total — unverified until billing reconciliation
await post("mrr","200","revenue",false,"Inventory baseline 2026-11: $200/month total reported; was previously seeded as $400 verified in error. Reconcile against payments before verifying.");
await post("clients.count","2 paying clients: A1 Property Services and Preferred Plumbing","revenue,copy",false,src);
await post("revenue.per_client","Reported ~$100–$200 per client/month — reconcile; do not treat as verified","revenue",false,src);
await post("revenue.goal","$50,000 per month long-term stretch objective, not a forecast","revenue",false,src);
const F=[
["price.website","$97 per month","pricing,copy"],["price.lead_system","$197 per month","pricing,copy"],["price.plus","$297 per month (bilingual)","pricing,copy"],["price.own_it","$1,497 one time","pricing,copy"],
["guarantee.money_back","30-day money-back guarantee on all plans","pricing,copy,compliance"],
["guarantee.lead","60-day lead guarantee on Lead System and Plus only. Never describe it as covering every plan.","pricing,copy,compliance"],
["offer.free","The only free offer is the free homepage preview (no cost, no obligation). Never offer a custom or free website, a free audit as the magnet, or a Local Visibility Check.","copy,outreach,compliance"],
["copy.spain","Spain and Spanish copy shows no prices.","copy"],
["contact.phone","(307) 500-3371","copy,outreach"],["contact.email","hello@kinexisdigital.com","copy"],["outreach.sender","coltonwehr@kinexisdigital.com is the only outreach sender.","outreach"],
["outreach.email","Email outreach is paused until a business postal address and a suppression list exist.","outreach,compliance"],
["outreach.dm","Colton sends every Facebook DM himself: 3 to 5 a day, about 40 minutes apart. No link or price in the first DM.","outreach,compliance"],
["deploy.policy","Deploy only with npm run deploy:worker after Colton approves the exact SHA. Never npm run deploy or npm run search:notify.","deploy,compliance"],
["clients.featured","A1 Property Services, Preferred Plumbing and bynmwcreative.com may be listed.","copy,outreach"],
["gsc.clicks_28d_baseline","1 organic click in reported 28-day period (historical snapshot)","seo"],
["gsc.impressions_7d_baseline","43.86 impressions/day reported 7-day period (historical snapshot)","seo"]
];
for(const[key,value,tags]of F)await post(key,value,tags,false,src);
console.log("\nAll facts loaded as UNVERIFIED. Confirm each in the dashboard (Ops → Business facts) after checking evidence.");
console.log("Revenue must stay unverified until billing records reconcile the $200 vs prior $400 discrepancy.");
