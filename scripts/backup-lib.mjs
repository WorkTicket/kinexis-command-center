// Plain-SQL dump of a node:sqlite database, used for local/dev/test. Production backups use `wrangler d1 export` (see backup.mjs).
const lit=v=>v===null||v===undefined?"NULL":typeof v==="number"?String(v):"'"+String(v).replace(/'/g,"''")+"'";
export function dumpSql(db){const m=db.prepare("SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all(),out=["BEGIN TRANSACTION;"];
 for(const o of m.filter(x=>x.type==="table"))out.push(o.sql+";");
 for(const o of m.filter(x=>x.type==="table")){for(const r of db.prepare(`SELECT * FROM "${o.name}"`).all()){const k=Object.keys(r);out.push(`INSERT INTO "${o.name}"(${k.map(x=>`"${x}"`).join(",")}) VALUES(${k.map(x=>lit(r[x])).join(",")});`)}}
 for(const o of m.filter(x=>x.type!=="table"))out.push(o.sql+";");out.push("COMMIT;");return out.join("\n")}
