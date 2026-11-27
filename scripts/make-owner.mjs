// Prints a one-time owner token and the SQL to register it. Run locally; never paste the token into chat or git.
import {randomBytes,createHash} from "node:crypto";
const dbn=process.argv[2]==="staging"?"kinexis-ops-staging":"kinexis-ops";
const tok="kx_"+randomBytes(32).toString("hex"),hash=createHash("sha256").update(tok).digest("hex");
console.log("OWNER TOKEN (shown once, store in a password manager):\n"+tok+"\n");
console.log("Register it:\nnpx wrangler d1 execute "+dbn+" --remote --command \"INSERT INTO agents(id,name,token_hash,scopes,created_at) VALUES('colton','Colton Wehr','"+hash+"','[\\\"*\\\"]',"+Date.now()+")\"");
