// Logical AI employee roles. Distinct from model_family (openai/anthropic/xai/cursor/human).
export const CONSTITUTION_VERSION="2026-11-27";

export const ROLES=[
  {id:"seo",name:"SEO Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request","metrics:write"],
   objectives:"Search strategy, keyword opportunities, indexing, authority",kpi:"Organic clicks and qualified search leads"},
  {id:"coding",name:"Coding Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request","releases:write"],
   objectives:"Engineering, integrations, website improvements",kpi:"Verified releases and defect rates"},
  {id:"design",name:"Design Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Website UX, UI and conversion design",kpi:"Usability and conversion improvements"},
  {id:"graphics",name:"Graphic Designer",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Brand assets, social graphics, advertisements",kpi:"Asset quality and first-pass acceptance"},
  {id:"copywriter",name:"Copy Writer Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Website copy, SEO articles, sales messaging",kpi:"Qualified traffic and conversions"},
  {id:"onboarding",name:"Onboarding Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Client intake, requirements and handoffs",kpi:"Onboarding time and completeness"},
  {id:"qa",name:"QA Launch Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Independent testing and launch verification",kpi:"Defects caught and escaped defects"},
  {id:"sales",name:"Sales & Proposals Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request","leads:write"],
   objectives:"Sales strategy, proposals and follow-ups",kpi:"Qualified opportunities and closed sales"},
  {id:"reporting",name:"Client Reporting Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request","metrics:write"],
   objectives:"Analytics and client performance reports",kpi:"Reporting accuracy and usefulness"},
  {id:"reputation",name:"Reputation & Local Presence",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Listings, reviews and local authority",kpi:"Verified local visibility improvements"},
  {id:"social",name:"Content & Social Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Facebook content and organic distribution",kpi:"Meaningful engagement and qualified inquiries"},
  {id:"niche",name:"Niche Market Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Industry and market research",kpi:"Qualified opportunities from recommended markets"},
  {id:"compliance",name:"Compliance Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Policy enforcement, privacy and risk review",kpi:"Prevented violations and missed risks"},
  {id:"support",name:"Client Support Agent",model_family:"openai",scopes:["read","tasks:write","approvals:request"],
   objectives:"Customer requests, issues and retention",kpi:"Resolution time and client retention"},
  {id:"grok",name:"Grok Operations Coordinator",model_family:"xai",scopes:["read","goals:write","metrics:write","leads:write","dm:log","tasks:write","approvals:request","releases:write","routines:write"],
   objectives:"Operations coordination, lead discovery, research and routine execution",kpi:"Verified leads and completed operational cycles"},
  {id:"claude",name:"Claude Engineering Reviewer",model_family:"anthropic",scopes:["read","tasks:write","approvals:request","releases:write"],
   objectives:"Engineering architecture, independent strategic review and complex problem-solving",kpi:"Substantiated challenges and verified architecture decisions"},
  {id:"cursor",name:"Cursor Implementation Agent",model_family:"cursor",scopes:["read","tasks:write","approvals:request","releases:write"],
   objectives:"Implementation, source code maintenance, testing and technical execution",kpi:"Verified releases and defect rates"}
];

export function roleById(id){return ROLES.find(r=>r.id===id)||null}
