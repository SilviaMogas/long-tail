// Offline checks that the Worker and the Vercel Function serve the same routes.
// Fetch is stubbed so CoinGecko and Solana are not called. Run: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import vercel from "../api/index.js";
import { dispatch, requestForHandler } from "../api/index.js";

let fetches = 0;
globalThis.fetch = async () => {
  fetches += 1;
  throw new Error("offline");
};

async function hit(handler, path, method = "GET", env) {
  const res = await handler(new Request("https://desk.local" + path, { method }), env);
  const body = await res.text();
  return { status: res.status, body, type: res.headers.get("content-type") || "", allow: res.headers.get("allow") || "" };
}

const pages = [
  ["/", 200, "Solana Tokenisation Desk", "text/html"],
  ["/note", 200, "What the desk can say", "text/html"],
  ["/note/", 200, "What the desk can say", "text/html"],
  ["/method", 200, "How a figure gets onto the page", "text/html"],
    ["/privacy", 200, "Privacy policy", "text/html"],
  ["/asset/buidl", 200, "BUIDL", "text/html"],
  ["/asset/buidl/", 200, "BUIDL", "text/html"],
  ["/asset/nope", 404, "could not be found", "text/html"],
  ["/asset/NOT-A-SLUG", 404, "could not be found", "text/html"],
  ["/missing", 404, "could not be found", "text/html"],
];

for (const [path, status, text, type] of pages) {
  const viaWorker = await hit((req, env) => worker.fetch(req, env), path);
  assert.equal(viaWorker.status, status, "worker " + path);
  assert.ok(viaWorker.body.includes(text), "worker body " + path);
  assert.ok(viaWorker.type.startsWith(type), "worker type " + path);
  const direct = await hit((req) => dispatch(req), path);
  assert.equal(direct.status, status, "vercel direct " + path);
  assert.ok(direct.body.includes(text), "vercel direct body " + path);
}

assert.equal(fetches, 0, "page routes do not call the network");

const method = await hit((req, env) => worker.fetch(req, env), "/method");
assert.equal(method.body.includes("/static/app.js"), false, "method page has no app script");
assert.ok(method.body.includes("/static/desk.css"), "method page links the stylesheet");

const deskPage = await hit((req, env) => worker.fetch(req, env), "/");
assert.ok(deskPage.body.includes("/static/app.js"), "desk page loads the browser app");
assert.ok(deskPage.body.includes("/icon.svg"), "desk page links the icon");
assert.ok(deskPage.body.includes("https://www.trustthesignal.media/"), "masthead links to Trust the Signal");
assert.ok(deskPage.body.includes('property="og:title"'), "pages carry an Open Graph title");
const assetShell = await hit((req, env) => worker.fetch(req, env), "/asset/buidl");
assert.ok(assetShell.body.includes("BUIDL"), "asset shell names the asset");
assert.ok(assetShell.body.includes("og:image"), "asset pages carry an Open Graph image");
assert.ok(assetShell.body.includes("/og.svg"));
assert.equal(deskPage.body.includes("secret-demo-key"), false);

const withKey = await hit((req, env) => worker.fetch(req, env), "/", "GET", { COINGECKO_API_KEY: "secret-demo-key", SOLANA_RPC_URL: "https://rpc.example" });
assert.equal(withKey.body.includes("secret-demo-key"), false, "the demo key is not written into the page");
assert.equal(withKey.body.includes("rpc.example"), false, "the RPC URL is not written into the page");

const post = await hit((req, env) => worker.fetch(req, env), "/note", "POST");
assert.equal(post.status, 405);
assert.equal(post.body, "Method not allowed");
assert.equal(post.allow, "GET, HEAD");

const head = await hit((req, env) => worker.fetch(req, env), "/method", "HEAD");
assert.equal(head.status, 200);
assert.ok(head.body.includes("How a figure gets onto the page"));

const unknownCoin = await hit((req) => vercel.fetch(req), "/api/chart/not-a-coin");
assert.equal(unknownCoin.status, 404);
assert.equal(unknownCoin.type, "application/json");
assert.deepEqual(JSON.parse(unknownCoin.body), { error: "Not a coin on this desk." });
assert.equal(fetches, 0, "an unknown chart coin is rejected before fetch");

const unknownPools = await hit((req) => vercel.fetch(req), "/api/pools/not-an-asset");
assert.equal(unknownPools.status, 404);
assert.deepEqual(JSON.parse(unknownPools.body), { error: "Not an asset on this desk." });
assert.equal(fetches, 0, "an unknown pools asset is rejected before fetch");
const silentPools = await hit((req, env) => worker.fetch(req, env), "/api/pools/nvdax");
assert.equal(silentPools.status, 200);
assert.deepEqual(JSON.parse(silentPools.body), [], "a silent GeckoTerminal is an empty pool list, not an invented one");
const methodExit = await hit((req, env) => worker.fetch(req, env), "/method");
assert.ok(methodExit.body.includes('id="exit"'), "the method page documents the exit test");

const chart = await hit((req) => dispatch(new Request("https://desk.local/api?path=/api/chart/usd-coin&days=90")), "");
assert.equal(chart.status, 200, "chart rewrite");
assert.equal(chart.type, "application/json");
assert.deepEqual(JSON.parse(chart.body), []);
const chartDefault = await hit((req, env) => worker.fetch(req, env), "/api/chart/usd-coin?days=14");
assert.equal(chartDefault.status, 200, "an unsupported window falls back to seven days");
assert.deepEqual(JSON.parse(chartDefault.body), []);

const desk = await hit((req) => dispatch(req), "/api/desk");
assert.equal(desk.status, 200);
const deskJson = JSON.parse(desk.body);
assert.equal(deskJson.assets.length, 13, "desk has 13 assets even when sources are silent");
assert.ok(deskJson.failures.length > 0, "silent sources are reported");
assert.equal(deskJson.usedCoinGeckoKey, false, "no key is used when the env var is unset");

const feed = await hit((req, env) => worker.fetch(req, env), "/feed.xml");
assert.equal(feed.status, 200);
assert.ok(feed.type.includes("atom+xml"), "feed content type");
assert.ok(feed.body.includes("<feed"));
assert.ok(feed.body.includes("Not a recommendation"));
const issuer = await hit((req, env) => worker.fetch(req, env), "/issuer/ondo");
assert.equal(issuer.status, 200);
assert.ok(issuer.body.includes("Ondo"));
assert.ok(issuer.body.includes('property="og:title"'));
const issuerVia = await hit((req) => dispatch(req), "/api?path=/issuer/blackrock");
assert.equal(issuerVia.status, 200);
assert.ok(issuerVia.body.includes("BlackRock / Securitize"));
const issuerMissing = await hit((req, env) => worker.fetch(req, env), "/issuer/nope");
assert.equal(issuerMissing.status, 404);
assert.ok(issuerMissing.body.includes("could not be found"));
const embed = await hit((req, env) => worker.fetch(req, env), "/embed/desk");
assert.equal(embed.status, 200);
assert.ok(embed.body.includes('data-page="embed-desk"'));
assert.ok(embed.body.includes("frame-ancestors") === false);
const embedHeaders = await worker.fetch(new Request("https://desk.local/embed/desk"));
assert.ok((embedHeaders.headers.get("content-security-policy") || "").includes("frame-ancestors *"));
const embedAsset = await hit((req) => vercel.fetch(req), "/embed/asset/buidl");
assert.equal(embedAsset.status, 200);
assert.ok(embedAsset.body.includes("BUIDL"));
assert.ok((embedAsset.type || "").includes("text/html") || embedAsset.body.includes("<!DOCTYPE html"));
const embedMissing = await hit((req, env) => worker.fetch(req, env), "/embed/asset/nope");
assert.equal(embedMissing.status, 404);
const methodDocs = await hit((req, env) => worker.fetch(req, env), "/method");
assert.ok(methodDocs.body.includes("/feed.xml"));
assert.ok(methodDocs.body.includes("/issuer/"));
assert.ok(methodDocs.body.includes("The Signal Dispatch"));
const insecure = await hit((req, env) => worker.fetch(req, env), "/api/desk", "GET", { SOLANA_RPC_URL: "http://rpc.example" });
assert.equal(insecure.status, 200);
assert.ok(JSON.parse(insecure.body).failures.includes("SOLANA_RPC_URL was not https, so the default RPC was used."));

const rewritten = await hit((req) => vercel.fetch(req), "/api?path=/asset/nope");
assert.equal(rewritten.status, 404);
assert.ok(rewritten.body.includes("could not be found"));

const preserved = requestForHandler(new Request("https://desk.local/asset/buidl"));
assert.equal(new URL(preserved.url).pathname, "/asset/buidl");
const fromQuery = requestForHandler(new Request("https://desk.local/api?path=/note"));
assert.equal(new URL(fromQuery.url).pathname, "/note");
const rejected = requestForHandler(new Request("https://desk.local/api?path=//evil.example"));
assert.equal(new URL(rejected.url).pathname, "/api");

for (const file of ["public/icon.svg", "public/og.svg", "public/static/app.js", "public/static/core.js", "public/static/desk.css"]) {
  assert.ok(readFileSync(file, "utf8").length > 0, file + " is a static file");
}
assert.ok(readFileSync("public/og.svg", "utf8").includes("#f4f1ea"));
assert.ok(readFileSync("public/static/core.js", "utf8").includes("GyWgeqpy5GueU2YbkE8xqUeVEokCMMCEeUrfbtMw6phr"));
assert.ok(readFileSync("public/static/desk.css", "utf8").includes("--bg:#f4f1ea"));
assert.ok(readFileSync("public/static/desk.css", "utf8").includes("--water:#1e6fd9"));

console.log("routes: all checks passed");
