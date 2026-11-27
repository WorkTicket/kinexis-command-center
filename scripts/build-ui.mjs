import {readFileSync,writeFileSync} from "node:fs";
const html=readFileSync(new URL("../src/ui.html",import.meta.url),"utf8");
writeFileSync(new URL("../src/ui.js",import.meta.url),"// Generated from ui.html by scripts/build-ui.mjs. Do not edit by hand.\nexport const UI="+JSON.stringify(html)+";\n");
console.log("ui.js built,",html.length,"bytes");
