// Checks that every legal-source URL still answers. Run on a machine with internet: npm run check:links
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/lib/legal/sources.ts", import.meta.url), "utf8");
const urls = [...new Set([...src.matchAll(/https:\/\/[^"'\s]+/g)].map((m) => m[0]))];
let bad = 0;
for (const url of urls) {
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20_000), headers: { "user-agent": "LePraMim-linkcheck/1.0" } });
    console.log(r.ok ? "OK  " : "FAIL", r.status, url);
    if (!r.ok) bad++;
  } catch (e) {
    console.log("FAIL", "---", url, e.message);
    bad++;
  }
}
console.log(`\n${urls.length - bad}/${urls.length} links OK`);
process.exit(bad ? 1 : 0);
