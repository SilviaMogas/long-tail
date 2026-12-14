// Offline checks of the asset list and the derived-figure maths. Run: npm test
import assert from "node:assert/strict";
import { ASSETS, SECTIONS, toUnits, valueAt, gapBp, topShare, hasSupply, zeroSupply, fmtBp, fmtUsd, fmtPct, tone, normalizeChartDays } from "../public/static/core.js";

assert.equal(ASSETS.length, 13, "13 assets on the desk");
assert.equal(new Set(ASSETS.map((a) => a.mint)).size, 13, "mints are unique");
assert.equal(new Set(ASSETS.map((a) => a.coinId)).size, 13, "CoinGecko ids are unique");
for (const a of ASSETS) {
  assert.match(a.mint, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, a.symbol + " mint is base58");
  assert.ok(SECTIONS.some((s) => s.id === a.group), a.symbol + " belongs to a section");
}
assert.equal(toUnits("1234567", 6), 1.234567);
assert.equal(toUnits("0", 6), 0);
assert.equal(toUnits("abc", 6), null);
assert.equal(valueAt("2000000", 6, 1.5), 3);
assert.ok(Math.abs(gapBp(1.001, 1) - 10) < 1e-9);
assert.equal(topShare(["25", "25"], "100"), 0.5);
assert.ok(hasSupply("10") && !hasSupply("0") && zeroSupply("000") && !zeroSupply("1"));
assert.equal(fmtBp(12.34), "+12.3 bp");
assert.equal(fmtUsd(null), "Not returned");
assert.match(fmtUsd(1), /1\.0000$/);
assert.equal(fmtUsd(2.5e9, true), "US$2.50bn");
assert.equal(fmtPct(-1.234), "-1.23%");
assert.equal(tone(0.01), "flat");
assert.equal(normalizeChartDays(7), 7);
assert.equal(normalizeChartDays("30"), 30);
assert.equal(normalizeChartDays(90), 90);
assert.equal(normalizeChartDays(14), 7);
assert.equal(normalizeChartDays("nope"), 7);
console.log("unit: all checks passed");
