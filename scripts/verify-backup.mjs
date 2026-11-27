// Proves a backup can actually be restored: loads the .sql file into a fresh empty database and checks it.
// Usage: node --no-warnings scripts/verify-backup.mjs backups/kinexis-ops-20261126-0700.sql
import {DatabaseSync} from "node:sqlite";import {readFileSync} from "node:fs";
const f=process.argv[2];if(!f){console.error("Give the backup .sql file");process.exit(1)}
const db=new DatabaseSync(":memory:");let fail=false;const bad=m=>{console.log("FAIL "+m);fail=true};
try{db.exec(readFileSync(f,"utf8"))}catch(e){bad("the file does not load: "+e.message);process.exit(1)}
const ic=db.prepare("PRAGMA integrity_check").get();console.log(ic.integrity_check==="ok"?"OK   integrity check":"FAIL integrity check: "+JSON.stringify(ic));if(ic.integrity_check!=="ok")fail=true;
const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(x=>x.name);
for(const need of["agents","leads","dm_events","dnc","tasks","task_events","approvals","releases","fact_versions","audit"])if(!tables.includes(need))bad("missing table "+need);
console.log("Rows per table: "+tables.map(t=>t+"="+db.prepare(`SELECT COUNT(*) n FROM "${t}"`).get().n).join(", "));
const trig=db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type='trigger'").get().n;
if(trig<7){console.log("WARN append-only triggers are missing from the dump ("+trig+" found). After restoring, run schema.sql again; it is safe to repeat and recreates them.")}else console.log("OK   append-only triggers present ("+trig+")");
const dn=db.prepare("SELECT COUNT(*) n FROM dnc").get().n;console.log("OK   do-not-contact entries restored: "+dn);
console.log(fail?"\nBACKUP NOT USABLE":"\nBACKUP RESTORES CLEANLY");process.exit(fail?1:0);
