// Smoke test against a running `npx wrangler dev` (default http://localhost:8787).
// Run: npx wrangler dev   (in one terminal), then: npm run test:worker
const base = process.env.DESK_URL || "http://localhost:8787";
const checks = [
  ["/", 200, "Solana Tokenisation Desk"],
  ["/note", 200, "What the desk can say"],
  ["/method", 200, "How a figure gets onto the page"],
  ["/asset/buidl", 200, "BUIDL"],
  ["/asset/nope", 404, "could not be found"],
  ["/static/app.js", 200, "readDesk"],
  ["/static/core.js", 200, "GyWgeqpy5GueU2YbkE8xqUeVEokCMMCEeUrfbtMw6phr"],
  ["/static/desk.css", 200, "--bg:#141311"],
  ["/api/chart/usd-coin", 200, "["],
];
let failed = 0;
for (const [path, status, text] of checks) {
  const res = await fetch(base + path);
  const body = await res.text();
  const pass = res.status === status && body.includes(text);
  if (!pass) failed += 1;
  console.log((pass ? "ok  " : "FAIL") + " " + path + " " + res.status);
}
const desk = await (await fetch(base + "/api/desk")).json();
console.log("/api/desk assets:", desk.assets.length, "priced:", desk.assets.filter((a) => a.priceUsd != null).length, "supply:", desk.assets.filter((a) => a.supplyRaw != null).length, "failures:", desk.failures);
if (desk.assets.length !== 13) failed += 1;
process.exitCode = failed ? 1 : 0;
