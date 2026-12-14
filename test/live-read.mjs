// Live read check: runs the same read the browser makes (CoinGecko, GeckoTerminal,
// publicnode Solana RPC) from Node and reports what came back for each of the 13 assets.
// Run: npm run test:live
import { ASSETS, browserConfig, readDesk, hasSupply, zeroSupply, fmtUsd, fmtUnits, fmtBp, gapBp } from "../public/static/core.js";

const desk = await readDesk(browserConfig());
let ok = 0;
for (const a of ASSETS) {
  const r = desk.assets.find((x) => x.slug === a.slug);
  const priced = r.priceUsd != null;
  const supplied = r.supplyRaw != null;
  if (priced && supplied) ok += 1;
  const gap = gapBp(r.poolPriceUsd, r.priceUsd);
  console.log(
    a.symbol.padEnd(7),
    ("price " + fmtUsd(r.priceUsd)).padEnd(22),
    ("supply " + (zeroSupply(r.supplyRaw) ? "0 (none on Solana)" : fmtUnits(r.supplyRaw, r.decimals))).padEnd(30),
    "pool " + (r.poolStatus === "none" ? "No Solana pool" : gap != null ? fmtBp(gap) : r.poolStatus),
  );
}
console.log("categories:", desk.categories.map((c) => c.id + "=" + fmtUsd(c.marketCap, true)).join(", "));
console.log("slot:", desk.slot, "rpc:", desk.rpcHost, "failures:", desk.failures.length ? desk.failures : "none");
console.log(ok + "/" + ASSETS.length + " assets returned both a CoinGecko price and a Solana supply");
if (ok !== ASSETS.length) process.exitCode = 1;
