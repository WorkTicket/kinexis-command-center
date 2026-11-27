// Exports the production database and immediately proves the export restores. Run it weekly and before every release.
// Usage: node scripts/backup.mjs [production|staging]
import {execFileSync} from "node:child_process";import {mkdirSync} from "node:fs";
const env=process.argv[2]||"production",db=env==="staging"?"kinexis-ops-staging":"kinexis-ops",st=new Date().toISOString().replace(/[-:T]/g,"").slice(0,12);
mkdirSync("backups",{recursive:true});const out=`backups/${db}-${st}.sql`;
const npx=process.platform==="win32"?"npx.cmd":"npx";
execFileSync(npx,["wrangler","d1","export",db,"--remote","--output",out],{stdio:"inherit",shell:process.platform==="win32"});
execFileSync(process.execPath,["--no-warnings","scripts/verify-backup.mjs",out],{stdio:"inherit"});
console.log("\nSaved and verified: "+out+"\nKeep a copy outside this computer (cloud drive). D1 also has built-in point-in-time restore (Time Travel); check its retention on your plan.");
