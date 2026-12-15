// Offline checks of the asset list and the derived-figure maths. Run: npm test
import assert from "node:assert/strict";
import { ASSETS, SECTIONS, exitCapacityUsd, exitCapacity2, exitCapacity5, wallStreetRows, toUnits, valueAt, gapBp, topShare, hasSupply, zeroSupply, fmtBp, fmtUsd, fmtPct, tone, normalizeChartDays, ISSUERS, issuerBySlug, issuerLabel, citation, deskBrief, atomFeed, assetsForIssuer, poolCover, fmtPer100, poolTurnover, sizeCheck, exitRows, exitBrief, b58decode, b58encode, associatedTokenAddress, walletExit, parseWire, serverConfig, browserConfig, coingeckoTarget } from "../public/static/core.js";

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
assert.equal(ISSUERS.length, 6, "six issuers");
for (const a of ASSETS) assert.ok(ISSUERS.some((i) => i.issuer === a.issuer), a.symbol + " has an issuer page");
assert.equal(issuerLabel(issuerBySlug("blackrock")), "BlackRock / Securitize");
assert.equal(issuerLabel(issuerBySlug("paypal")), "PayPal / Paxos");
assert.equal(issuerLabel(issuerBySlug("backed")), "Backed / xStocks");
assert.equal(assetsForIssuer(issuerBySlug("ondo")).length, 2);
assert.equal(citation({
  figure: "US$13.58bn tokenised assets tracked on Solana",
  sources: ["CoinGecko", "Solana mainnet"],
  when: "14 Dec 2026 18:40 UTC",
  url: "https://example.test/",
}), "US$13.58bn tokenised assets tracked on Solana — Trust the Signal Solana Tokenisation Desk, data CoinGecko & Solana mainnet, 14 Dec 2026 18:40 UTC, https://example.test/");
const emptyBrief = deskBrief({ fetchedAt: "2026-12-14T18:40:00.000Z", assets: [] });
assert.equal(emptyBrief.totalText, "Not returned");
assert.ok(emptyBrief.reading.includes("not a recommendation"));
const feed = atomFeed({ fetchedAt: "2026-12-14T18:40:00.000Z", assets: [] }, "https://example.test");
assert.ok(feed.includes("<feed"));
assert.ok(feed.includes("Not a recommendation"));
assert.ok(feed.includes("<author><name>Trust the Signal</name></author>"));
assert.ok(feed.includes("https://example.test/note"));
// The exit test
assert.equal(poolCover(5, 100), 0.05);
assert.equal(poolCover(null, 100), null);
assert.equal(poolCover(5, 0), null);
assert.equal(fmtPer100(0.0378), "US$3.78 per US$100");
assert.equal(fmtPer100(0.00001), "Under US$0.01 per US$100");
assert.equal(fmtPer100(null), "Not returned");
assert.equal(poolTurnover(300, 100), 3);
assert.equal(poolTurnover(300, 0), null);
assert.equal(sizeCheck(10, { poolStatus: "none" }).band, "no-pool");
assert.equal(sizeCheck(10, { poolStatus: "quoted", poolReserveUsd: null }).band, "unread");
assert.equal(sizeCheck(0, { poolStatus: "quoted", poolReserveUsd: 100 }).band, "none");
assert.equal(sizeCheck(0.5, { poolStatus: "quoted", poolReserveUsd: 100 }).band, "small");
assert.equal(sizeCheck(3, { poolStatus: "quoted", poolReserveUsd: 100 }).band, "moderate");
assert.equal(sizeCheck(10, { poolStatus: "quoted", poolReserveUsd: 100 }).band, "visible");
assert.equal(sizeCheck(30, { poolStatus: "quoted", poolReserveUsd: 100 }).band, "heavy");
assert.equal(sizeCheck(150, { poolStatus: "quoted", poolReserveUsd: 100 }).band, "larger");
assert.equal(sizeCheck(150, { poolStatus: "quoted", poolReserveUsd: 100 }).share, 1.5);
const exitDesk = {
  fetchedAt: "2026-12-14T18:40:00.000Z",
  assets: [
    { slug: "nvdax", supplyRaw: "100000000000", decimals: 8, priceUsd: 100, poolReserveUsd: 5000, poolVolume24hUsd: 10000, poolStatus: "quoted", globalMarketCap: 200000 },
    { slug: "aaplx", supplyRaw: "100000000000", decimals: 8, priceUsd: 100, poolReserveUsd: 500, poolVolume24hUsd: null, poolStatus: "quoted", globalMarketCap: 50000 },
    { slug: "buidl", supplyRaw: "1000000000", decimals: 6, priceUsd: 1, poolReserveUsd: null, poolStatus: "none", globalMarketCap: null },
    { slug: "ousg", supplyRaw: "0", decimals: 6, priceUsd: 110, poolReserveUsd: null, poolStatus: "none", globalMarketCap: null },
    { slug: "usdc", supplyRaw: "1000000", decimals: 6, priceUsd: 1, poolReserveUsd: null, poolStatus: "unread", globalMarketCap: null },
  ],
};
const ex = new Map(exitRows(exitDesk).map((x) => [x.asset.slug, x]));
assert.equal(ex.get("nvdax").value, 100000);
assert.equal(ex.get("nvdax").cover, 0.05);
assert.equal(ex.get("nvdax").turnover, 2);
assert.equal(ex.get("nvdax").capRatio, 0.5);
assert.equal(ex.get("aaplx").capRatio, 2);
assert.equal(ex.get("buidl").cover, 0, "a listed token with no pool has a cover of zero");
assert.equal(ex.get("ousg").cover, null, "zero supply is not scored");
assert.equal(ex.get("usdc").cover, null, "an unread pool is not scored as zero");
assert.equal(ex.get("spyx").cover, null, "an asset missing from the read is not scored");
const eb = exitBrief(exitDesk);
assert.deepEqual(eb.rows.map((x) => x.asset.slug), ["buidl", "aaplx", "nvdax"], "ranked thinnest first");
assert.equal(eb.thinnest.asset.slug, "aaplx");
assert.equal(eb.noPool.length, 1);
assert.equal(eb.groups.find((g) => g.id === "equity").cover, 5500 / 200000);
assert.ok(eb.reading.includes("US$2.75 sat in the Solana pools"));
assert.ok(eb.reading.includes("BUIDL"));
assert.ok(eb.reading.includes("not a recommendation"));
assert.ok(exitBrief({ assets: [] }).reading.includes("Nothing has been filled in"));
assert.ok(atomFeed(exitDesk, "https://example.test").includes("The exit test"));
// Wallet check: base58 round trip and a real associated token account (USDC, checked against mainnet on 15 Dec 2026)
const owner = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
assert.equal(b58encode(b58decode(owner)), owner);
assert.equal(b58decode(owner).length, 32);
const usdcAsset = ASSETS.find((a) => a.symbol === "USDC");
assert.equal(await associatedTokenAddress(owner, usdcAsset.mint, "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"), "FGETo8T8wMcN2wCjav8VK6eh3dLk63evNDPxzLSJra8B");
const wx = walletExit([{ asset: usdcAsset, amount: 1000 }], { assets: [{ slug: usdcAsset.slug, priceUsd: 1, poolReserveUsd: 2000 }] });
assert.equal(wx[0].usd, 1000);
assert.equal(wx[0].check.band, "heavy");
assert.equal(walletExit([{ asset: usdcAsset, amount: 5 }], { assets: [] })[0].check.band, "unread");
const wire = parseWire('<rss><channel><item><title>A &amp; B</title><link>https://www.trustthesignal.media/insights/x</link><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate></item><item><title>Off site</title><link>https://evil.test/x</link></item></channel></rss>');
assert.equal(wire.length, 1);
assert.equal(wire[0].title, "A & B");
assert.equal(wire[0].date, "2026-12-14T10:00:00.000Z");

// The two per cent read: constant-product capacity maths
assert.equal(exitCapacityUsd(null, 0.02), null);
assert.equal(exitCapacityUsd(0, 0.02), null);
assert.equal(exitCapacityUsd(1000, 0), null);
// p = 2%: factor 1/sqrt(0.98) - 1 ~= 0.0101525, quote side is half the reserve
assert.ok(Math.abs(exitCapacityUsd(1e6, 0.02) - 1e6 / 2 * 0.0101525) < 1e6 * 1e-6, "2% capacity matches constant-product maths");
// a sale at capacity moves the price just under the band
const cap = exitCapacity2(1e6);
assert.ok(cap > 4000 && cap < 6000, "US$1m reserve allows roughly US$5k inside 2%");
assert.ok(exitCapacity5(1e6) > exitCapacity2(1e6), "the 5% band is wider than the 2% band");
assert.ok(Math.abs(exitCapacity5(1e6) / cap - 2.55) < 0.1, "5% capacity is about 2.5x the 2% capacity");
const wsDesk = { assets: [
  { slug: "spyx", poolReserveUsd: 1e6, poolStatus: "ok", supplyRaw: "1000000000", decimals: 6, priceUsd: 100 },
  { slug: "buidl", poolStatus: "none", supplyRaw: "1000000000", decimals: 6, priceUsd: 1 },
] };
const wsRows = wallStreetRows(wsDesk);
assert.equal(wsRows.length, 2, "both assets appear");
assert.equal(wsRows[0].asset.slug, "buidl", "no-pool asset ranks shallowest");
assert.equal(wsRows[0].cap5, 0, "no-pool capacity is zero, not null");
assert.ok(wsRows[1].cap2 > 4000 && wsRows[1].cap2 < 6000, "pooled asset keeps its constant-product capacity");


// CoinGecko key selection: a Pro (Analyst) key wins and goes to pro-api; a Demo key stays on the public host.
{
  const none = serverConfig({});
  assert.equal(none.coinGeckoPlan, null);
  assert.deepEqual([coingeckoTarget(none).origin, coingeckoTarget(none).header], ["https://api.coingecko.com", null]);
  const demo = serverConfig({ COINGECKO_API_KEY: "demo-k" });
  assert.equal(demo.coinGeckoPlan, "demo");
  assert.deepEqual([coingeckoTarget(demo).origin, coingeckoTarget(demo).header], ["https://api.coingecko.com", "x-cg-demo-api-key"]);
  const pro = serverConfig({ COINGECKO_API_KEY: "demo-k", COINGECKO_PRO_API_KEY: " pro-k " });
  assert.equal(pro.coinGeckoPlan, "pro");
  assert.equal(pro.coinGeckoKey, "pro-k");
  assert.deepEqual([coingeckoTarget(pro).origin, coingeckoTarget(pro).header], ["https://pro-api.coingecko.com", "x-cg-pro-api-key"]);
  const browser = browserConfig();
  assert.equal(coingeckoTarget(browser).header, null, "the browser never sends a key");
}

console.log("unit: all checks passed");
