// Solana Tokenisation Desk: browser renderer.
// Reads CoinGecko, GeckoTerminal and Solana from the visitor's browser (see /method for why),
// falls back to /api/desk, and renders the desk, the weekly note or an asset page.
import {
  ASSETS, SECTIONS, NOT_RETURNED, browserConfig, readDesk, readChart, hasFigures, hasSupply, zeroSupply,
  fmtWhen, fmtDay, fmtUsd, fmtUnits, fmtPct, fmtBp, fmtShare, fmtCount, toUnits, valueAt, gapBp, topShare, tone, programLabel,
  normalizeChartDays, deskBrief, citation, fmtCiteWhen, issuerForAsset, issuerLabel, issuerBySlug, assetsForIssuer,
  exitRows, exitBrief, fmtPer100, fmtTimes, sizeCheck, readTokenPools, isNum, THIN_COVER, readWalletHoldings, walletExit, wallStreetRows, exitCapacity5,
} from "./core.js";

const READ_KEY = "tts-desk-read-v3";
const SUPPLY_KEY = "tts-supply-v1";
const READ_TTL = 480000; // about eight minutes
const CHART_TTL = 900000;
const MOVER_PCT = 3;
const SPREAD_BP = 25;
const GROUP_LABEL = { treasury: "Treasuries", equity: "xStocks", stablecoin: "Stablecoins" };
const CATEGORY_FOR = { treasury: "tokenized-treasuries", equity: "xstocks-ecosystem", stablecoin: "stablecoins" };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const shortAddr = (a) => (a.length <= 12 ? a : a.slice(0, 4) + "..." + a.slice(-4));
const LOADING_LEDE = "Reading CoinGecko and Solana in this browser. Figures appear when a source answers. Nothing is filled in ahead of that.";

let filter = { group: "all", q: "", sort: "symbol", dir: "asc" };
let lastRows = [];
let chartDays = 7;
let supplyNote = { at: null, changes: [] };
let supplyNoted = false;
const WATCH_KEY = "tts-watch-v1";
let watchState = null;
let watchNoted = false;
let watchAlerts = {};
const SIZE_KEY = "tts-size-v1";
let positionUsd = 10000;
try {
  const fromUrl = Number(new URLSearchParams(location.search).get("size"));
  const saved = Number(localStorage.getItem(SIZE_KEY));
  if (Number.isFinite(fromUrl) && fromUrl > 0) positionUsd = fromUrl;
  else if (Number.isFinite(saved) && saved > 0) positionUsd = saved;
} catch {}

// ---------------------------------------------------------------- read with tab cache

function loadCached() {
  try {
    const raw = sessionStorage.getItem(READ_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved?.read?.desk || Date.now() - saved.savedAt > READ_TTL || !hasFigures(saved.read.desk)) return null;
    return saved.read;
  } catch {
    return null;
  }
}

function saveCached(read) {
  if (!hasFigures(read.desk)) return;
  try {
    sessionStorage.setItem(READ_KEY, JSON.stringify({ savedAt: Date.now(), read }));
  } catch {}
}

async function getDesk(onFirstPass) {
  const cached = loadCached();
  if (cached) return cached;
  let desk = null;
  try {
    desk = await readDesk(browserConfig(), onFirstPass);
  } catch {
    desk = null;
  }
  if (desk && hasFigures(desk)) {
    const read = { desk, source: "browser" };
    saveCached(read);
    return read;
  }
  try {
    const res = await fetch("/api/desk", { cache: "no-store" });
    if (!res.ok) throw new Error("The server read returned " + res.status + ".");
    const server = await res.json();
    const read = { desk: server, source: "server" };
    saveCached(read);
    return read;
  } catch (err) {
    if (desk) return { desk, source: "browser" };
    throw err instanceof Error ? err : new Error("The desk could not be read.");
  }
}

async function getChart(coinId, days) {
  const windowDays = normalizeChartDays(days);
  const key = "tts-chart-v2-" + coinId + "-" + windowDays;
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.points?.length > 1 && Date.now() - saved.savedAt < CHART_TTL) return saved.points;
    }
  } catch {}
  let points = [];
  try {
    points = await readChart(coinId, browserConfig(), windowDays);
  } catch {
    points = [];
  }
  if (points.length < 2) {
    try {
      const res = await fetch("/api/chart/" + encodeURIComponent(coinId) + "?days=" + windowDays, { cache: "no-store" });
      if (res.ok) points = await res.json();
      if (!Array.isArray(points)) points = [];
    } catch {
      points = [];
    }
  }
  if (points.length > 1) {
    try {
      sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), points }));
    } catch {}
  }
  return points;
}

function recallSupply(desk) {
  let previous = null;
  try {
    previous = JSON.parse(localStorage.getItem(SUPPLY_KEY) || "null");
  } catch {}
  const supplies = {};
  const changes = [];
  for (const a of ASSETS) {
    const r = readFor(desk, a);
    const raw = r?.supplyRaw && /^\d+$/.test(r.supplyRaw) ? r.supplyRaw : null;
    supplies[a.slug] = raw;
    const before = previous?.supplies?.[a.slug];
    if (previous && before && raw && before !== raw) {
      changes.push({ symbol: a.symbol, from: fmtUnits(before, r?.decimals ?? null), to: fmtUnits(raw, r?.decimals ?? null) });
    }
  }
  try {
    localStorage.setItem(SUPPLY_KEY, JSON.stringify({ savedAt: new Date().toISOString(), supplies }));
  } catch {}
  return { at: previous?.savedAt || null, changes };
}

// ---------------------------------------------------------------- shared pieces

function colophon({ when, slot, host, via }) {
  const readLine = when
    ? "<p>Read at " + esc(when) + (slot ? ". Slot " + new Intl.NumberFormat("en-GB").format(slot) : "") + "." +
      (via === "browser" ? " Taken in this browser, not from the server address." : "") +
      (via === "server" ? " Taken by the server, after the browser read did not return figures." : "") + "</p>"
    : "";
  return '<footer class="colophon"><div><p>Market figures from the <a href="https://www.coingecko.com/" rel="noopener noreferrer">CoinGecko API</a>. ' +
    'Solana pool prices from <a href="https://www.geckoterminal.com/" rel="noopener noreferrer">GeckoTerminal</a>, CoinGecko\'s public on-chain API. ' +
    "Supply and token accounts from Solana mainnet" + (host ? " via " + esc(host) : "") + ".</p>" + readLine + "</div>" +
    "<p>A derived figure is labelled as derived. This desk is a research view. It is not an offer, a solicitation or a trading venue.</p>" +
    '<p><a href="https://www.trustthesignal.media/">Trust the Signal</a>, published from New York. Built in December 2026 as new work for the Long Tail hackathon, Analytics, Data and Media.</p></footer>';
}

function chart(points, days, spread) {
  const windowDays = normalizeChartDays(days);
  const extra = spread ? '<p class="quiet">' + esc(spread) + "</p>" : "";
  if (!points || points.length < 2) return '<p class="quiet">CoinGecko did not return a ' + windowDays + "-day series on this read.</p>" + extra;
  const prices = points.map((p) => p.price);
  let lo = Math.min(...prices);
  let hi = Math.max(...prices);
  const mid = (lo + hi) / 2;
  const minSpan = Math.max(0.004 * Math.abs(mid), 2e-4);
  if (hi - lo < minSpan) {
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
  }
  const d = points
    .map((p, i) => (i === 0 ? "M" : "L") + (12 + (i / (points.length - 1)) * 696).toFixed(1) + "," + (12 + (1 - (p.price - lo) / (hi - lo)) * 196).toFixed(1))
    .join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  return '<figure class="chart"><svg viewBox="0 0 720 220" role="img" aria-label="' + windowDays + '-day CoinGecko price"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6"></path></svg>' +
    "<figcaption><span>" + esc(fmtDay(first.t)) + " " + esc(fmtUsd(first.price)) + "</span><span>" + esc(fmtDay(last.t)) + " " + esc(fmtUsd(last.price)) + "</span></figcaption></figure>" + extra;
}

function spreadSentence(asset, r) {
  const poolGap = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
  if (r?.poolStatus === "none") return "GeckoTerminal listed the token and no Solana pool price. The line is the CoinGecko series only.";
  if (poolGap == null || r?.poolPriceUsd == null) return "The line is the CoinGecko series. A Solana pool price was not returned, so there is no spread on this read.";
  return "Latest Solana pool " + fmtUsd(r.poolPriceUsd) + " against CoinGecko " + fmtUsd(r.priceUsd) + ", a spread of " + fmtBp(poolGap) + ". The line is CoinGecko, not the pool.";
}

const readFor = (desk, asset) => desk.assets.find((r) => r.slug === asset.slug);

function pageUrl(path) {
  try {
    return location.origin + path;
  } catch {
    return path;
  }
}

function citeButton(text) {
  return '<button type="button" class="cite" data-cite="' + esc(text) + '">Cite this</button><span class="cite-status quiet" role="status"></span>';
}

function readWatch() {
  try {
    const parsed = JSON.parse(localStorage.getItem(WATCH_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveWatch(state) {
  watchState = state;
  try {
    localStorage.setItem(WATCH_KEY, JSON.stringify(state));
  } catch {}
}

function loadWatch() {
  if (!watchState) watchState = readWatch();
  return watchState;
}

/** Record a change only for slugs this view will show, then refresh those baselines from the latest stored list. */
function noteWatch(desk, slugs) {
  if (watchNoted || !slugs?.length) return;
  watchNoted = true;
  const state = readWatch();
  for (const slug of slugs) {
    const row = state[slug];
    if (!row?.on) continue;
    const asset = ASSETS.find((a) => a.slug === slug);
    const r = asset ? readFor(desk, asset) : null;
    const changed = !!row.seen && (
      (row.priceUsd != null && r?.priceUsd != null && row.priceUsd !== r.priceUsd) ||
      (row.supplyRaw && r?.supplyRaw && row.supplyRaw !== r.supplyRaw)
    );
    watchAlerts[slug] = { changed, at: row.at || null };
    state[slug] = { on: true, seen: true, at: row.at || new Date().toISOString(), priceUsd: r?.priceUsd ?? null, supplyRaw: r?.supplyRaw ?? null, change24h: r?.change24h ?? null };
  }
  saveWatch(state);
}

function toggleWatch(slug, desk) {
  const state = readWatch();
  if (state[slug]?.on) {
    delete state[slug];
    delete watchAlerts[slug];
  } else {
    const asset = ASSETS.find((a) => a.slug === slug);
    const r = desk && asset ? readFor(desk, asset) : null;
    state[slug] = { on: true, seen: true, at: new Date().toISOString(), priceUsd: r?.priceUsd ?? null, supplyRaw: r?.supplyRaw ?? null, change24h: r?.change24h ?? null };
  }
  saveWatch(state);
}

function watchButton(slug) {
  const on = !!loadWatch()[slug]?.on;
  return '<button type="button" class="cite" data-watch="' + slug + '" aria-pressed="' + (on ? "true" : "false") + '">' + (on ? "Watching" : "Watch") + "</button>";
}

function digestBlock() {
  return '<aside class="digest"><p class="kicker">Get the weekly signal</p><p>The Signal Dispatch is Trust the Signal\'s weekly newsletter. This desk does not send email.</p><p><a href="https://www.trustthesignal.media/newsletter">Subscribe to The Signal Dispatch</a> · <a href="/feed.xml">RSS feed of this desk</a></p></aside>';
}

function embedBox(path, title) {
  return '<p class="meta"><button type="button" data-embed="' + esc(path) + '" data-embed-title="' + esc(title) + '">Embed</button></p><pre id="embed-code" class="embed-code" hidden></pre>';
}

function modelRow(asset, r) {
  const change = r?.change24h ?? null;
  const poolGap = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
  const pegGap = asset.usdPeg == null ? null : gapBp(r?.priceUsd ?? null, asset.usdPeg);
  const positive = hasSupply(r?.supplyRaw);
  const zero = zeroSupply(r?.supplyRaw);
  const value = positive ? valueAt(r?.supplyRaw ?? null, r?.decimals ?? null, r?.priceUsd ?? null) : null;
  const noPool = r?.poolStatus === "none";
  let badge = "";
  if (poolGap != null && poolGap >= SPREAD_BP) badge = "Premium";
  else if (poolGap != null && poolGap <= -SPREAD_BP) badge = "Discount";
  else if (noPool) badge = "No Solana pool";
  return {
    asset, r, change, poolGap, pegGap, value, zero, positive, noPool, badge,
    mover: change != null && Math.abs(change) >= MOVER_PCT,
    share: topShare(r?.largest?.map((x) => x.amountRaw) ?? [], r?.supplyRaw ?? null),
  };
}

function deskModels(desk) {
  return ASSETS.map((a) => modelRow(a, readFor(desk, a)));
}

function csvCell(value) {
  const s = value == null ? "" : String(value);
  return /[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

function visibleRows() {
  const q = filter.q.trim().toLowerCase();
  return lastRows.filter((row) => {
    const groupOk = filter.group === "all" || row.group === filter.group;
    const text = (row.symbol + " " + row.name + " " + row.issuer + " " + row.mint).toLowerCase();
    return groupOk && (!q || text.includes(q));
  });
}

function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const EXPORT_KEYS = ["symbol", "name", "category", "issuer", "mint", "priceUsd", "change24hPct", "change7dPct", "supplyRaw", "solanaValueUsd", "poolReserveUsd", "poolCoverPer100Usd", "poolVolume24hUsd", "poolTurnover24h", "poolPriceUsd", "poolGapBp", "pegGapBp", "poolStatus", "badge"];

// ---------------------------------------------------------------- the exit test

const smallShare = (a) => (isNum(a) && a > 0 && a < 0.0001 ? "under 0.01%" : fmtShare(a));

function sizeLine(x, r) {
  const check = sizeCheck(positionUsd, r);
  const share = check.share == null ? "" : fmtUsd(positionUsd, true) + " is " + smallShare(check.share) + " of pool reserve. ";
  return '<span class="size-out" data-band="' + check.band + '">' + esc(share + check.text) + "</span>";
}

function sizeBox(label) {
  return '<div class="sizebox"><label>' + esc(label) + ' <span class="money">US$ <input id="size-input" type="number" inputmode="decimal" min="1" step="1000" value="' + esc(String(positionUsd)) + '"></span></label>' +
    '<p class="quiet">A size comparison against the reserve GeckoTerminal reports. It is not a quote: the price a trade gets depends on each pool and on routing.</p></div>';
}

function exitBadge(x, thin) {
  if (x.noPool) return '<span class="badge">No exit by pool</span>';
  return thin ? '<span class="badge">Thin</span>' : "";
}

function poolLine(x) {
  if (x.noPool) return "GeckoTerminal lists no Solana pool.";
  const reserve = "Pool reserve " + fmtUsd(x.reserve, true);
  if (x.volume == null) return reserve + ".";
  if (x.turnover != null && x.turnover >= 0.1) return reserve + ", traded " + fmtTimes(x.turnover) + " over in 24 hours.";
  return reserve + ". 24 hour pool volume " + fmtUsd(x.volume, true) + ".";
}

function coverFigure(ex, zero) {
  if (ex?.noPool && ex.value != null) return "No Solana pool";
  if (ex?.cover != null) return fmtPer100(ex.cover);
  return zero ? "No supply on this mint" : NOT_RETURNED;
}

function coverSub(ex) {
  if (ex?.noPool) return "Nothing to sell into on a Solana DEX";
  if (ex?.reserve == null) return "Pool reserve not returned";
  return "Reserve " + fmtUsd(ex.reserve, true) + (ex.volume == null ? "" : ". 24h volume " + fmtUsd(ex.volume, true));
}

/** 100 squares, one per US$1 in issue. The filled part is the dollars that sit in Solana pools. */
function dollarGrid(cover, label, small) {
  const pct = isNum(cover) ? Math.max(0, Math.min(100, cover * 100)) : 0;
  return '<div class="tank' + (small ? " tank-sm" : "") + '" role="img" aria-label="' + esc(label) + '"><span class="water" style="--h:' + pct.toFixed(2) + '%"></span></div>';
}

function shareUrl(figure) {
  const text = "Only " + figure + " of every US$100 of tokenised stocks on Solana sits in a Solana pool you could sell into. Can you get out?";
  return "https://x.com/intent/post?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(pageUrl("/"));
}

function exitHero(brief) {
  const equity = brief.groups.find((g) => g.id === "equity");
  if (equity?.cover == null) return "";
  const figure = fmtPer100(equity.cover).replace(" per US$100", "");
  const thin = brief.thinnest ? brief.thinnest.asset.symbol + " " + fmtPer100(brief.thinnest.cover) : NOT_RETURNED;
  const none = brief.noPool.length ? brief.noPool.map((x) => x.asset.symbol).join(", ") + " · " + fmtUsd(brief.noPoolValue, true) : "None on this read";
  return '<section class="hero" aria-label="The exit test in one figure"><div class="hero-num"><p class="kicker">Live from Solana mainnet and CoinGecko</p><strong>' + esc(figure) + '</strong><span>of every <b>US$100</b> of tokenised stocks issued on Solana sits in a Solana pool you could sell into.</span>' +
    '<dl class="hero-stats"><div><dt>Thinnest</dt><dd>' + esc(thin) + '</dd></div><div><dt>No Solana pool</dt><dd>' + esc(none) + '</dd></div><div><dt>Read</dt><dd>' + esc(brief.when) + "</dd></div></dl>" +
    '<p class="hero-cta"><a href="#wallet">Check my wallet</a><a class="alt" href="#exit-title">Try a position size</a><a class="alt" target="_blank" rel="noopener" href="' + esc(shareUrl(figure)) + '">Share on X</a></p></div>' +
    '<div class="hero-grid"><p class="tank-top">Tank = US$100 of tokenised stocks issued</p>' + dollarGrid(equity.cover, figure + " of US$100 in Solana pools") +
    '<p class="tank-scale"><span>Empty</span><span>Water = what sits in Solana pools</span></p></div></section>';
}

function whySection() {
  return '<section class="why" aria-labelledby="why-title"><h2 id="why-title">What this is for</h2>' +
    "<p>Tokenised stocks and funds on Solana are sold as liquid: buy any time, sell any time. But selling on Solana needs someone to buy from you. That someone is a <b>pool</b>: money sitting in a decentralised exchange, ready to take the other side of your sale. If the pool is small and your position is big, you either cannot sell, or you push the price down doing it.</p>" +
    "<p>Say you hold <b>US$50,000</b> of a tokenised stock. Connect a wallet or type the size below, and this desk answers one of three ways: <strong>You can get out</strong> — the position is small next to the pools. <strong>You would move the price</strong> — it is a large share of them. <strong>No Solana exit</strong> — there is no pool here at all; the way out is the issuer, not a DEX.</p>" +
    "<p>That is all this page does: <b>before you buy, it tells you whether you can sell</b>. It is read-only, nothing is signed, and none of it is investment advice.</p></section>";
}

function whoSection() {
  const personas = [
    ["Holders and DeFi users", "If I put US$25k in, can I get out on Solana?", "Today that means crossing GeckoTerminal, Solscan and CoinGecko by hand. Here it is one number and one input."],
    ["DAO and company treasurers", "Which of these can we unwind on-chain, and which only through the issuer?", "Issuer pages describe redemption. Dashboards show issuance. This desk shows which tokens have an on-chain exit at all, with a citable line for the risk memo."],
    ["Writers and analysts", "Is tokenised liquidity real, or only issuance?", "Issuance totals are everywhere. Cover — pools against issuance — is not. The desk gives a citable figure, an embeddable card, an auto-written note and a feed."],
  ];
  return '<section class="who" aria-labelledby="who-title"><h2 id="who-title">Who uses this desk</h2><div class="who-grid">' +
    personas.map(([t, q, d]) => '<div class="who-card"><strong>' + t + "</strong><em>&ldquo;" + q + "&rdquo;</em><span>" + d + "</span></div>").join("") +
    '</div><p class="who-diff"><b>What is different.</b> RWA dashboards report how much has been tokenised. DEX screeners report pools one at a time. This desk divides one by the other — per asset, ranked thinnest first — and lets the reader test their own size. As far as the author has found, no public tool shows this ratio for tokenised assets on Solana.</p></section>';
}

function tickerTape(desk) {
  const rows = (desk?.assets || []).filter((r) => isNum(r.priceUsd) && isNum(r.change24h));
  if (rows.length < 3) return "";
  const sym = (slug) => ASSETS.find((a) => a.slug === slug)?.symbol || slug.toUpperCase();
  const item = (r) => {
    const up = r.change24h >= 0;
    const cls = up ? "up" : "down";
    const arrow = up ? "\u25B2" : "\u25BC";
    return '<span class="tape-item"><b>' + esc(sym(r.slug)) + "</b> " + esc(fmtUsd(r.priceUsd)) + ' <span class="' + cls + '">' + arrow + " " + esc(fmtPct(r.change24h)) + "</span></span>";
  };
  const strip = rows.map(item).join('<span class="tape-sep">\u00B7</span>');
  const when = fmtCiteWhen(desk?.fetchedAt);
  return '<div class="tape" role="marquee" aria-label="Latest prices and 24 hour moves, read ' + esc(when) + '"><div class="tape-track">' + strip + '<span class="tape-sep">\u00B7</span>' + strip + "</div></div>";
}

function wallStreetSection(desk) {
  const rows = wallStreetRows(desk);
  if (rows.length < 3) return "";
  const thinnest = rows[0];
  const line = (x) => {
    if (x.noPool) return '<tr><td><a href="/asset/' + x.asset.slug + '"><b>' + esc(x.asset.symbol) + "</b></a></td><td>" + esc(fmtUsd(x.value, true)) + '</td><td colspan="2" class="ws-none">No Solana pool. The exit is the issuer, at the issuer&#39;s pace.</td></tr>';
    const c5 = x.cap5 != null ? fmtUsd(x.cap5, true) : NOT_RETURNED;
    const c2 = x.cap2 != null ? fmtUsd(x.cap2, true) : NOT_RETURNED;
    return '<tr><td><a href="/asset/' + x.asset.slug + '"><b>' + esc(x.asset.symbol) + "</b></a></td><td>" + esc(fmtUsd(x.value, true)) + "</td><td>" + esc(c2) + "</td><td>" + esc(c5) + "</td></tr>";
  };
  return '<section class="wallstreet" aria-labelledby="ws-title"><h2 id="ws-title">The two per cent read</h2>' +
    '<p class="wire-lede">How Wall Street would put the question: not <i>what is it worth</i> but <b>what size can you trade before you move the price</b>. An equity desk calls that market depth. Here it is measured against every Solana pool the token has, using the constant-product maths the pools themselves run on.</p>' +
    '<div class="ws-table-wrap"><table class="ws-table"><thead><tr><th>Asset</th><th>Issued on Solana</th><th>Exit inside 2% impact</th><th>Exit inside 5% impact</th></tr></thead><tbody>' +
    rows.map(line).join("") +
    "</tbody></table></div>" +
    (thinnest ? '<p class="ws-note">The thinnest door on the desk: ' + (thinnest.noPool
      ? '<b>' + esc(thinnest.asset.symbol) + '</b> has no Solana pool at all — a holder cannot sell on-chain at any size. The exit is the issuer, at the issuer&#39;s pace.'
      : 'a holder of <b>' + esc(thinnest.asset.symbol) + '</b> can sell about <b>' + esc(thinnest.cap5 != null && thinnest.cap5 > 0 ? fmtUsd(thinnest.cap5, true) : "next to nothing") + '</b> before the constant-product price moves five cents in the dollar.') + ' For comparison, a mid-cap US equity typically absorbs seven figures inside that band.</p>' : "") +
    '<p class="quiet">Method: constant-product pool maths on the aggregated Solana pool reserves from GeckoTerminal, reserves assumed split evenly, before fees and routing. Concentrated liquidity can deepen the band; thin tails can worsen it. This is the arithmetic floor of the exit, not a quote, and not investment advice.</p></section>';
}

function howToRead() {
  const steps = [
    ["1", "Pick an asset", "Tokenised Apple, Nvidia, a treasury fund or a dollar, as issued on Solana."],
    ["2", "See what is in the pools", "Out of every US$100 issued, how many dollars sit in Solana trading pools today."],
    ["3", "Test your size", "Type what you hold. The desk shows how big that is next to the pool you would sell into."],
  ];
  return '<ol class="howto" aria-label="How to read this desk">' + steps.map(([n, t, d]) => '<li><b>' + n + "</b><strong>" + t + "</strong><span>" + d + "</span></li>").join("") + "</ol>";
}

function riskMap(desk) {
  const bySlug = new Map((desk?.assets || []).map((r) => [r.slug, r]));
  const pts = exitRows(desk).map((x) => ({ x, ch: bySlug.get(x.asset.slug)?.change24h })).filter((p) => p.x.asset.group !== "stablecoin" && !p.x.zero && isNum(p.ch) && (p.x.noPool || isNum(p.x.cover)));
  if (pts.length < 3) return "";
  const W = 900, H = 440, L = 70, R = 20, T = 30, B = 50;
  const lo = Math.log10(0.001), hi = Math.log10(0.2);
  const maxCh = Math.max(2, ...pts.map((p) => Math.abs(p.ch))) * 1.15;
  const xOf = (p) => (p.x.noPool || p.x.cover <= 0.001 ? L + 12 : L + ((Math.log10(Math.min(p.x.cover, 0.2)) - lo) / (hi - lo)) * (W - L - R));
  const yOf = (ch) => T + ((maxCh - ch) / (2 * maxCh)) * (H - T - B);
  const midX = L + ((Math.log10(THIN_COVER) - lo) / (hi - lo)) * (W - L - R);
  const midY = yOf(0);
  const zone = (x, y, w, h, cls) => '<rect class="' + cls + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '"/>';
  const label = (x, y, t, anchor) => '<text class="zlabel" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + anchor + '">' + esc(t) + "</text>";
  const placed = [];
  const dots = pts.map((p) => ({ p, cx: xOf(p), cy: yOf(p.ch) })).sort((a, b) => a.cy - b.cy).map(({ p, cx, cy }) => {
    const free = (side, y) => !placed.some((q) => Math.abs(q.y - y) < 17 && (side > 0 ? q.x2 > cx && q.x1 < cx + 100 : q.x2 > cx - 100 && q.x1 < cx));
    const tries = [[1, cy + 4], [-1, cy + 4], [1, cy - 13], [-1, cy - 13], [1, cy + 21], [-1, cy + 21]];
    const [side, ly] = tries.find(([sd, y]) => free(sd, y)) || tries[0];
    placed.push({ x1: side > 0 ? cx : cx - 100, x2: side > 0 ? cx + 100 : cx, y: ly });
    const lx = side > 0 ? cx + 11 : cx - 11;
    const danger = p.ch < 0 && (p.x.noPool || p.x.cover < THIN_COVER);
    const tip = p.x.asset.symbol + ": " + fmtPct(p.ch) + " in 24h, " + (p.x.noPool ? "no Solana pool" : fmtPer100(p.x.cover) + " in Solana pools");
    return '<a href="/asset/' + p.x.asset.slug + '"><g class="dot' + (danger ? " danger" : "") + '"><title>' + esc(tip) + '</title><circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="7"/><text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (side > 0 ? "start" : "end") + '">' + esc(p.x.asset.symbol) + "</text></g></a>";
  }).join("");
  const ticks = [[0.01, "US$1"], [0.1, "US$10"]].map(([v, t]) => {
    const x = L + ((Math.log10(v) - lo) / (hi - lo)) * (W - L - R);
    return '<text class="tick" x="' + x.toFixed(1) + '" y="' + (H - B + 20) + '" text-anchor="middle">' + t + "</text>";
  }).join("");
  const svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-labelledby="map-title map-desc"><desc id="map-desc">Each asset placed by its 24 hour price move on CoinGecko and by how much of its value sits in Solana pools.</desc>' +
    zone(L, midY, midX - L, H - B - midY, "z-danger") + zone(L, T, midX - L, midY - T, "z-thin") + zone(midX, T, W - R - midX, midY - T, "z-ok") + zone(midX, midY, W - R - midX, H - B - midY, "z-deep") +
    '<line class="axis" x1="' + L + '" y1="' + midY.toFixed(1) + '" x2="' + (W - R) + '" y2="' + midY.toFixed(1) + '"/><line class="axis" x1="' + midX.toFixed(1) + '" y1="' + T + '" x2="' + midX.toFixed(1) + '" y2="' + (H - B) + '"/>' +
    label(L + 8, H - B - 10, "Falling, thin exit: the door is small", "start") + label(L + 8, T + 18, "Rising, thin exit", "start") + label(W - R - 8, T + 18, "Rising, deep exit", "end") + label(W - R - 8, H - B - 10, "Falling, deep exit", "end") +
    ticks + '<text class="tick" x="' + (L + 12) + '" y="' + (H - B + 20) + '" text-anchor="middle">No pool</text><text class="axis-t" x="' + ((L + W - R) / 2).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle">In Solana pools, per US$100 issued (log scale)</text>' +
    '<text class="axis-t" transform="translate(16 ' + ((T + H - B) / 2).toFixed(1) + ') rotate(-90)" text-anchor="middle">24h price move</text>' + dots + "</svg>";
  return '<section class="riskmap" aria-labelledby="map-title"><h2 id="map-title">Exit risk map</h2><p class="wire-lede">Where each tokenised stock and treasury stands right now: price direction from CoinGecko against how much of it sits in Solana pools. Bottom left is the crowded door: the price is falling and the pool is thin. This is a picture of the last 24 hours, not a forecast.</p><div class="map-box">' + svg + "</div></section>";
}

function wireSection(desk) {
  const brief = exitBrief(desk);
  const db = deskBrief(desk);
  const lines = [];
  if (brief.thinnest) lines.push(["Thinnest exit", brief.thinnest.asset.symbol + ": only " + fmtPer100(brief.thinnest.cover) + " issued has a Solana pool behind it."]);
  if (brief.noPool.length) lines.push(["No exit on Solana", brief.noPool.map((x) => x.asset.symbol).join(", ") + ": " + fmtUsd(brief.noPoolValue, true) + " issued, zero Solana pools. The way out is the issuer, not a DEX."]);
  const hot = brief.rows.filter((x) => isNum(x.turnover)).sort((a, b) => b.turnover - a.turnover)[0];
  if (hot) lines.push(["Hottest pool", hot.asset.symbol + " pools traded " + fmtTimes(hot.turnover) + " their reserve in 24h."]);
  if (db.mover) lines.push(["Biggest 24h move", db.moverText + " on CoinGecko."]);
  if (brief.deepest && !brief.deepest.noPool) lines.push(["Deepest exit", brief.deepest.asset.symbol + ": " + fmtPer100(brief.deepest.cover) + " sits in Solana pools."]);
  const chain = lines.map(([k, v]) => "<li><b>" + esc(k) + "</b><span>" + esc(v) + "</span></li>").join("");
  return '<section class="wire" aria-labelledby="wire-title"><h2 id="wire-title">The wire</h2><p class="wire-lede">Market reporting from Trust the Signal next to what the chain is doing right now.</p><div class="wire-cols">' +
    '<div><h3>Markets, from Trust the Signal</h3><ul class="wire-news" id="wire-news"><li class="quiet">Loading the latest pieces.</li></ul><p class="wire-more"><a href="https://www.trustthesignal.media">Read more on trustthesignal.media</a> or <a href="https://www.trustthesignal.media/newsletter">get The Signal Dispatch</a>.</p></div>' +
    '<div><h3>On-chain, right now</h3><ul class="wire-chain">' + chain + '</ul><p class="quiet">Written by the page from this read (' + esc(brief.when) + "). Not a recommendation.</p></div></div></section>";
}

let wireItems = null;

function paintWire() {
  const list = document.getElementById("wire-news");
  if (!list || wireItems == null) return;
  list.replaceChildren();
  if (!wireItems.length) { list.append(el("li", "The Trust the Signal feed did not answer. Open trustthesignal.media for the latest.", "quiet")); return; }
  for (const it of wireItems) {
    const li = document.createElement("li");
    const a = el("a", it.title);
    a.href = it.link;
    li.append(a);
    if (it.date) li.append(el("span", new Date(it.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), "sub"));
    list.append(li);
  }
}

let walletState = { status: "idle", address: "", rows: [], error: "" };

function walletSection() {
  return '<section class="wallet" id="wallet" aria-labelledby="wallet-title"><div class="wallet-copy"><h2 id="wallet-title">Check my wallet</h2>' +
    "<p>Connect a wallet or paste any Solana address. The desk finds the tokenised stocks, treasuries and dollars it holds and tells you, for each one, how big the position is next to the Solana pool you would sell into.</p>" +
    '<p class="quiet">Read-only. Nothing is signed and no transaction is asked for. The address goes to a public Solana RPC, nowhere else.</p></div>' +
    '<div class="wallet-act"><div class="wallet-btns"><button type="button" class="primary" data-wallet="phantom">Connect Phantom</button><button type="button" data-wallet="solflare">Connect Solflare</button></div>' +
    '<form id="wallet-form" class="wallet-form"><label for="wallet-input">Or paste an address</label><div><input id="wallet-input" name="address" autocomplete="off" spellcheck="false" placeholder="Solana address"><button type="submit">Check</button></div></form>' +
    '<div id="wallet-out" aria-live="polite"></div></div></section>';
}

function paintWallet() {
  const out = document.getElementById("wallet-out");
  if (!out) return;
  out.replaceChildren();
  const s = walletState;
  if (s.status === "idle") return;
  if (s.status === "reading") { out.append(el("p", "Reading " + short(s.address) + " on Solana mainnet.", "quiet")); return; }
  if (s.status === "error") { out.append(el("p", s.error, "wallet-err")); return; }
  const n = s.rows.length;
  const plural = n > 1 ? "s" : "";
  const what = n ? " holds " + n + " asset" + plural + " tracked on this desk." : " holds none of the assets tracked on this desk.";
  const head = el("p", short(s.address) + what, "wallet-head");
  out.append(head);
  if (!s.rows.length) return;
  const list = el("ol", null, "wallet-list");
  for (const r of s.rows) {
    const li = document.createElement("li");
    li.dataset.band = r.check.band;
    const a = el("a", r.asset.symbol);
    a.href = "/asset/" + r.asset.slug;
    const top = el("span", null, "w-top");
    top.append(a, el("strong", r.usd == null ? NOT_RETURNED : fmtUsd(r.usd, true)));
    const verdict = el("span", WALLET_WORD[r.check.band] || "", "w-verdict");
    const detail = el("span", r.check.share == null ? r.check.text : fmtUsd(r.usd, true) + " is " + smallShare(r.check.share) + " of everything in its Solana pools.", "w-detail");
    li.append(top, verdict, detail);
    list.append(li);
  }
  out.append(list);
}

const WALLET_WORD = { small: "You can get out", moderate: "Mostly fine", visible: "You would move the price", heavy: "Hard to get out", larger: "You cannot get out on Solana", "no-pool": "No Solana exit", unread: "Not read" };

function short(addr) {
  return addr.length > 12 ? addr.slice(0, 4) + "…" + addr.slice(-4) : addr;
}

function exitPanel(desk) {
  const brief = exitBrief(desk);
  if (!brief.rows.length) return '<section class="exit" aria-labelledby="exit-title"><p class="kicker" id="exit-title">The exit test</p><p class="reading">' + esc(brief.reading) + "</p></section>";
  const cards = brief.groups.map((g) => "<li><span>" + esc(g.label) + "</span><strong>" + esc(g.cover == null ? NOT_RETURNED : fmtPer100(g.cover).replace(" per US$100", "")) + "</strong>" + (g.cover == null ? "" : dollarGrid(g.cover, g.label + ": " + fmtPer100(g.cover), true)) + "<span>" +
    esc(g.cover == null ? "No asset in this section returned all three figures." : "in Solana pools per US$100 in issue. " + fmtUsd(g.reserve, true) + " of reserve against " + fmtUsd(g.value, true) + " on Solana, " + g.count + " assets.") + "</span>" +
    (g.cover == null ? "" : citeButton(citation({ figure: g.label + " on Solana: " + fmtPer100(g.cover) + " in issue sat in Solana pools", sources: ["CoinGecko", "GeckoTerminal", "Solana mainnet"], when: brief.when, url: pageUrl("/") }))) + "</li>").join("");
  const max = Math.max(...brief.rows.map((x) => x.cover), 0);
  const bars = brief.rows.map((x) => {
    const r = readFor(desk, x.asset);
    const width = x.noPool || max <= 0 ? 0 : Math.max(1.5, Math.min(100, (x.cover / max) * 100));
    const thin = !x.noPool && x.cover < THIN_COVER;
    const figure = x.noPool ? "No Solana pool" : fmtPer100(x.cover);
    return '<li data-exit="' + x.asset.slug + '"><span><a href="/asset/' + x.asset.slug + '">' + esc(x.asset.symbol) + "</a>" + exitBadge(x, thin) + "</span><strong>" + esc(figure) + "</strong>" +
      '<span class="bar" role="img" aria-label="' + esc(x.asset.symbol + ": " + figure) + '"><span style="width:' + width.toFixed(1) + '%"></span></span>' +
      '<span class="sub">' + esc(fmtUsd(x.value, true) + " on Solana. " + poolLine(x)) + "</span>" + sizeLine(x, r) + "</li>";
  }).join("");
  return '<section class="exit" aria-labelledby="exit-title"><p class="kicker" id="exit-title">Every asset, ranked by how thin its pool is</p>' +
    "<h2>Tokenised is not the same as tradeable</h2>" +
    '<p class="reading">' + esc(brief.reading) + "</p>" +
    '<ul class="facts">' + cards + "</ul>" +
    sizeBox("Check a position against the pools") +
    '<ol class="cats exit-rank">' + bars + "</ol>" +
    '<p class="quiet">Ranked thinnest first. Pool cover is GeckoTerminal\'s total reserve for the token on Solana, divided by the Solana supply at the CoinGecko price. Under US$1 per US$100 is marked Thin. Issuer redemption and venues off Solana are not in this figure. Stablecoins are listed for scale: they are usually what a holder exits into. <a href="/method#exit">Method</a>.</p></section>';
}

function refreshSize(desk) {
  for (const li of document.querySelectorAll("[data-exit]")) {
    const a = ASSETS.find((x) => x.slug === li.dataset.exit);
    const out = li.querySelector(".size-out");
    if (!a || !out) continue;
    const check = sizeCheck(positionUsd, readFor(desk, a));
    out.dataset.band = check.band;
    out.textContent = (check.share == null ? "" : fmtUsd(positionUsd, true) + " is " + smallShare(check.share) + " of pool reserve. ") + check.text;
  }
}

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function quietLine(text) {
  return el("p", text, "quiet");
}

/** Pool rows come from a remote API, so they are written with textContent, never as HTML. */
function poolRow(p) {
  const check = sizeCheck(positionUsd, { poolStatus: "quoted", poolReserveUsd: p.reserveUsd });
  const tr = document.createElement("tr");
  const th = el("th");
  th.scope = "row";
  const link = el("a", String(p.name));
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(String(p.address))) link.href = "https://www.geckoterminal.com/solana/pools/" + p.address;
  link.rel = "noopener noreferrer";
  th.append(link, el("span", p.dex ? String(p.dex) : "DEX not named", "sub"));
  tr.append(th, el("td", fmtUsd(p.reserveUsd, true)), el("td", fmtUsd(p.volume24hUsd, true)), el("td", check.share == null ? NOT_RETURNED : smallShare(check.share)));
  return tr;
}

function renderPools(slot, asset, pools) {
  if (!slot) return;
  if (pools == null) return slot.replaceChildren(quietLine("Reading the Solana pools from GeckoTerminal."));
  if (pools === "failed") return slot.replaceChildren(quietLine("GeckoTerminal did not answer the pool list on this read, from this browser or from the server. Nothing has been filled in."));
  if (!pools.length) return slot.replaceChildren(quietLine("GeckoTerminal did not return a Solana pool for this token on this read."));
  const wrap = el("div", null, "table-scroll");
  const table = el("table", null, "accounts");
  table.append(el("caption", "Solana pools for " + asset.symbol, "sr"));
  const head = document.createElement("tr");
  for (const label of ["Pool", "Reserve", "24h volume", fmtUsd(positionUsd, true) + " as a share"]) {
    const th = el("th", label);
    th.scope = "col";
    head.append(th);
  }
  const thead = document.createElement("thead");
  thead.append(head);
  const tbody = document.createElement("tbody");
  tbody.append(...pools.slice(0, 8).map(poolRow));
  table.append(thead, tbody);
  wrap.append(table);
  const lead = pools.length > 8 ? "The eight largest of " + pools.length + " pools on GeckoTerminal's first page. " : "";
  slot.replaceChildren(wrap, quietLine(lead + "Reserve and volume are GeckoTerminal figures for each pool. A pool's reserve counts both sides of the pair, so what a seller can take out is smaller."));
}

function sizeVerdict(r) {
  const check = sizeCheck(positionUsd, r);
  const lead = check.share == null ? "" : fmtUsd(positionUsd, true) + " is " + smallShare(check.share) + " of the Solana pool reserve. ";
  return lead + check.text;
}

// ---------------------------------------------------------------- pages

function categoryOverview(desk, models) {
  const totals = SECTIONS.map((s) => {
    const rows = models.filter((m) => m.asset.group === s.id && m.value != null);
    const value = rows.reduce((sum, m) => sum + m.value, 0);
    return { section: s, value: rows.length ? value : null, count: rows.length };
  });
  const grand = totals.reduce((sum, t) => sum + (t.value || 0), 0);
  const cards = totals.map((t) => {
    const share = t.value != null && grand > 0 ? t.value / grand : null;
    const cap = desk.categories.find((c) => c.id === CATEGORY_FOR[t.section.id])?.marketCap ?? null;
    let compare = "";
    if (t.value != null && cap) {
      const ratio = t.value / cap;
      compare = ratio >= 0 && ratio <= 1
        ? " Set against CoinGecko's global " + fmtUsd(cap, true) + " category cap, that Solana value is " + fmtShare(ratio) + ". The cap is not a Solana supply."
        : " CoinGecko's global category cap is " + fmtUsd(cap, true) + ". It is a different measure, so no share of it is shown.";
    }
    const width = share == null ? 0 : Math.max(0, Math.min(100, share * 100));
    return "<li><p class=\"kicker\">" + esc(t.section.numeral + " · " + t.section.title) + "</p><strong>" + esc(t.value == null ? NOT_RETURNED : fmtUsd(t.value, true)) + "</strong><span class=\"sub\">" +
      esc(t.count ? t.count + " with both a supply and a price. Share of this desk's derived total: " + (share == null ? NOT_RETURNED : fmtShare(share)) + "." + compare : "No derived Solana value on this read.") +
      '</span><span class="bar" role="img" aria-label="' + esc(share == null ? "Share not returned" : fmtShare(share) + " of the derived Solana total") + '"><span style="width:' + width.toFixed(1) + '%"></span></span></li>';
  });
  return '<section aria-labelledby="cats-title"><h2 id="cats-title">By category</h2><p class="quiet">Each bar is that section\'s share of the derived Solana total on this desk. It is supply times the CoinGecko price. It is not a CoinGecko market cap.</p><ul class="cats">' + cards.join("") + "</ul></section>";
}

function signalsPanel(desk) {
  const moves = ASSETS.flatMap((a) => {
    const r = readFor(desk, a);
    return r?.change24h == null ? [] : [{ symbol: a.symbol, change: r.change24h }];
  }).sort((x, y) => Math.abs(y.change) - Math.abs(x.change));
  const gaps = ASSETS.flatMap((a) => {
    const r = readFor(desk, a);
    const g = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
    return g == null ? [] : [{ symbol: a.symbol, gap: g }];
  }).sort((x, y) => Math.abs(y.gap) - Math.abs(x.gap));
  const pegs = ASSETS.filter((a) => a.usdPeg != null).flatMap((a) => {
    const r = readFor(desk, a);
    const g = gapBp(r?.priceUsd ?? null, a.usdPeg);
    return g == null ? [] : [{ symbol: a.symbol, gap: g }];
  }).sort((x, y) => Math.abs(y.gap) - Math.abs(x.gap));
  const lines = [];
  lines.push(moves[0]
    ? "The largest 24 hour move on this list was " + moves[0].symbol + " at " + fmtPct(moves[0].change) + ", as CoinGecko reported it."
    : "CoinGecko did not return a 24 hour change, so there is no mover on this read.");
  lines.push(gaps[0]
    ? "The widest pool-versus-CoinGecko spread was " + gaps[0].symbol + " at " + fmtBp(gaps[0].gap) + ". A positive figure means the pool printed above CoinGecko. They are two markets at one moment, not a correction."
    : "No Solana pool price was paired with a CoinGecko price, so there is no spread to report.");
  if (pegs[0]) lines.push("Among tokens with a one-dollar reference, " + pegs[0].symbol + " sat furthest from it, at " + fmtBp(pegs[0].gap) + " on the CoinGecko price. USDY and OUSG are not in that comparison.");
  if (!supplyNote.at) lines.push("No earlier supply is stored in this browser, so this read does not claim a supply change.");
  else if (!supplyNote.changes.length) lines.push("Since the read kept in this browser at " + fmtWhen(supplyNote.at) + ", none of the stored supplies has changed.");
  else {
    const shown = supplyNote.changes.slice(0, 3).map((c) => c.symbol + " from " + c.from + " to " + c.to);
    const more = supplyNote.changes.length > 3 ? " And " + (supplyNote.changes.length - 3) + " more." : "";
    lines.push("Since the read kept in this browser at " + fmtWhen(supplyNote.at) + ", supply changed for " + shown.join("; ") + "." + more);
  }
  return '<section class="signals" aria-labelledby="signals-title"><p class="kicker" id="signals-title">Signals · auto-generated</p><p class="quiet">Written by the page from this read. Not edited, and not a recommendation.</p><ul>' +
    lines.map((line) => "<li>" + esc(line) + "</li>").join("") + "</ul></section>";
}

function deskPage(desk, source) {
  const models = deskModels(desk);
  const exits = new Map(exitRows(desk).map((x) => [x.asset.slug, x]));
  let total = 0;
  let counted = 0;
  const zeroes = [];
  let widest = null;
  const showHolders = desk.assets.some((r) => (r.largest && r.largest.length > 0) || r.holderCount != null);
  for (const m of models) {
    if (m.zero) zeroes.push(m.asset.symbol);
    if (m.value != null) {
      total += m.value;
      counted += 1;
    }
    if (m.poolGap != null && (widest == null || Math.abs(m.poolGap) > Math.abs(widest.gap))) widest = { symbol: m.asset.symbol, gap: m.poolGap };
  }
  const treasuries = desk.categories.find((c) => c.id === "tokenized-treasuries");
  const derivedNote = zeroes.length
    ? "Derived from " + counted + " assets with tokens in issue. " + zeroes.join(" and ") + " " + (zeroes.length === 1 ? "has" : "have") + " no supply on Solana and " + (zeroes.length === 1 ? "is" : "are") + " not included."
    : "Derived. " + counted + " of " + ASSETS.length + " assets returned both figures.";
  const failures = desk.failures.length
    ? '<section class="notice" aria-label="Read notes"><p>Some sources did not answer in full.</p><ul>' + desk.failures.map((f) => "<li>" + esc(f) + "</li>").join("") + "</ul></section>"
    : "";
  lastRows = models.map((m) => ({
    symbol: m.asset.symbol,
    name: m.asset.name,
    category: GROUP_LABEL[m.asset.group] || m.asset.group,
    group: m.asset.group,
    issuer: m.asset.issuer,
    mint: m.asset.mint,
    priceUsd: m.r?.priceUsd ?? null,
    change24hPct: m.change,
    change7dPct: m.r?.change7d ?? null,
    supplyRaw: m.r?.supplyRaw ?? null,
    solanaValueUsd: m.value,
    poolReserveUsd: exits.get(m.asset.slug)?.reserve ?? null,
    poolCoverPer100Usd: exits.get(m.asset.slug)?.cover == null ? null : exits.get(m.asset.slug).cover * 100,
    poolVolume24hUsd: exits.get(m.asset.slug)?.volume ?? null,
    poolTurnover24h: exits.get(m.asset.slug)?.turnover ?? null,
    poolPriceUsd: m.r?.poolPriceUsd ?? null,
    poolGapBp: m.poolGap,
    pegGapBp: m.pegGap,
    poolStatus: m.r?.poolStatus ?? "unread",
    badge: m.badge,
  }));
  const rows = models.map((m) => {
    const a = m.asset;
    const r = m.r;
    const gapTone = m.poolGap ?? (m.noPool ? null : m.pegGap);
    const gapText = m.poolGap != null ? fmtBp(m.poolGap) : m.noPool && m.pegGap != null ? fmtBp(m.pegGap) + " vs $1" : m.noPool ? "No Solana pool" : m.pegGap != null ? fmtBp(m.pegGap) + " vs $1" : NOT_RETURNED;
    const gapSub = m.poolGap != null ? "Pool vs CoinGecko" : m.noPool && m.pegGap != null ? "No Solana pool. CoinGecko vs $1" : m.noPool ? "GeckoTerminal has no pool" : a.usdPeg != null ? "CoinGecko vs peg" : "Pool price not returned";
    const holders = showHolders
      ? "<td>" + esc(fmtShare(m.share)) + '<span class="sub">' +
        esc(r?.holderCount != null ? fmtCount(r.holderCount) + " non-zero accounts" : r?.largest?.length ? r.largest.length + " largest accounts" : "Not on this read") + "</span></td>"
      : "";
    const badges = (m.badge ? '<span class="badge">' + esc(m.badge) + "</span>" : "") + (m.mover ? '<span class="badge">24h move</span>' : "");
    const issuer = issuerForAsset(a);
    const issuerHtml = issuer ? '<a href="/issuer/' + issuer.slug + '">' + esc(issuerLabel(issuer)) + "</a>" : esc(a.issuer);
    const rowCite = citation({
      figure: a.symbol + (m.zero ? " has no tokens in issue on Solana" : m.value == null ? " Solana value was not returned" : " " + fmtUsd(m.value, true) + " on Solana at the CoinGecko price"),
      sources: ["CoinGecko", "Solana mainnet"],
      when: fmtCiteWhen(desk.fetchedAt),
      url: pageUrl("/asset/" + a.slug),
    });
    const changed = watchAlerts[a.slug]?.changed;
    const ex = exits.get(a.slug);
    const coverCell = "<td>" + esc(coverFigure(ex, m.zero)) + '<span class="sub">' +
      esc(coverSub(ex)) + "</span></td>";
    const cap5 = ex ? exitCapacity5(ex.noPool ? 0 : ex.reserve) : null;
    const capText = ex?.noPool ? "No on-chain exit" : cap5 != null && cap5 > 0 ? fmtUsd(cap5, true) : NOT_RETURNED;
    const capSub = ex?.noPool ? "The exit is the issuer" : cap5 != null ? "Constant-product floor" : "Reserve not returned";
    const capCell = "<td>" + esc(capText) + '<span class="sub">' + esc(capSub) + "</span></td>";
    return '<tr class="' + (m.mover ? "mover " : "") + (changed ? "since-visit" : "") + '" data-group="' + a.group + '" data-symbol="' + esc(a.symbol) + '" data-search="' + esc((a.symbol + " " + a.name + " " + a.issuer).toLowerCase()) +
      '" data-value="' + (m.value == null ? "" : String(m.value)) + '" data-price="' + (r?.priceUsd == null ? "" : String(r.priceUsd)) + '" data-change="' + (m.change == null ? "" : String(m.change)) + '" data-gap="' + (m.poolGap == null ? "" : String(m.poolGap)) + '" data-cover="' + (ex?.cover == null ? "" : String(ex.cover)) + '">' +
      '<th scope="row"><a href="/asset/' + a.slug + '">' + esc(a.symbol) + "</a>" + badges + '<span class="sub">' + esc(a.name) + "<br>" + issuerHtml + "</span>" + citeButton(rowCite) + watchButton(a.slug) +
      (changed ? '<span class="sub">Changed since the last visit in this browser.</span>' : "") + "</th>" +
      "<td>" + esc(GROUP_LABEL[a.group] || a.group) + "</td>" +
      "<td>" + esc(m.zero ? "No supply on this mint" : fmtUnits(r?.supplyRaw ?? null, r?.decimals ?? null)) +
      '<span class="sub">' + esc(m.zero ? "No tokens in issue on Solana" : "At CoinGecko price " + fmtUsd(m.value, true)) + "</span></td>" +
      coverCell +
      capCell +
      "<td>" + esc(fmtUsd(r?.priceUsd)) + '<span class="sub">Global cap ' + esc(fmtUsd(r?.globalMarketCap, true)) + "</span></td>" +
      '<td class="' + tone(m.change) + '">' + esc(fmtPct(m.change)) + "</td>" +
      '<td class="' + tone(gapTone) + '">' + esc(gapText) + '<span class="sub">' + esc(gapSub) + "</span></td>" + holders + "</tr>";
  });
  const sortHead = (key, label) => '<th scope="col" data-sort-col="' + key + '" aria-sort="' + (filter.sort === key ? (filter.dir === "asc" ? "ascending" : "descending") : "none") + '"><button type="button" data-sort="' + key + '">' + label + "</button></th>";
  const table = '<div class="table-scroll" tabindex="0"><table id="desk-table"><caption class="sr">All assets on the desk</caption><thead><tr>' +
    sortHead("symbol", "Asset") + '<th scope="col">Category</th>' + sortHead("value", "Solana supply") + sortHead("cover", "In pools") + '<th scope="col">Exit ≤5%</th>' + sortHead("price", "CoinGecko") + sortHead("change", "24h") + sortHead("gap", "Pool gap") +
    (showHolders ? '<th scope="col">Largest accounts</th>' : "") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
  const chips = [["all", "All"], ["treasury", "Treasuries"], ["equity", "xStocks"], ["stablecoin", "Stablecoins"]].map(([id, label]) =>
    '<button type="button" data-group="' + id + '" aria-pressed="' + (filter.group === id ? "true" : "false") + '">' + label + "</button>").join("");
  const brief = deskBrief(desk);
  const summary = '<section class="summary" aria-labelledby="summary-title"><p class="kicker" id="summary-title">30-second summary</p><ul class="facts">' +
    '<li><span>Tracked on Solana</span><strong>' + esc(brief.totalText) + '</strong><span>Derived. Supply times the CoinGecko price. ' + counted + ' assets.</span>' + citeButton(citation({ figure: brief.totalText + " tokenised assets tracked on Solana", sources: ["CoinGecko", "Solana mainnet"], when: brief.when, url: pageUrl("/") })) + "</li>" +
    '<li><span>Largest share</span><strong>' + esc(brief.shareText) + '</strong><span>Share of this desk\'s derived total, not of a CoinGecko category cap.</span>' + citeButton(citation({ figure: "Largest category share on this desk: " + brief.shareText, sources: ["CoinGecko", "Solana mainnet"], when: brief.when, url: pageUrl("/") })) + "</li>" +
    '<li><span>Biggest 24h move</span><strong>' + esc(brief.moverText) + '</strong><span>CoinGecko. A move of ' + MOVER_PCT + '% or more is marked on the table.</span>' + citeButton(citation({ figure: "Largest 24 hour move: " + brief.moverText, sources: ["CoinGecko"], when: brief.when, url: pageUrl("/") })) + "</li>" +
    '<li><span>Data freshness</span><strong>' + esc(brief.when) + '</strong><span>UTC time of this read.</span>' + citeButton(citation({ figure: "Desk read at " + brief.when, sources: ["CoinGecko", "Solana mainnet", "GeckoTerminal"], when: brief.when, url: pageUrl("/") })) + "</li></ul>" +
    '<p class="quiet">Auto-generated from this read. Not edited, and not a recommendation.</p><p class="reading">' + esc(brief.reading) + "</p>" + embedBox("/embed/desk", "Trust the Signal Solana Tokenisation Desk") + "</section>";
  const main = tickerTape(desk) + '<nav class="jumpnav" aria-label="On this page"><a href="#ws-title">The two per cent read</a><a href="#map-title">Exit risk map</a><a href="#wire-title">The wire · press</a><a href="#content">The desk</a></nav>' + '<main class="wrap" id="content" data-read="' + source + '"><h1>Can you get out?</h1>' +
    '<p class="standfirst">The exit test for tokenised assets on Solana: before you buy, check whether you could sell.</p>' +
    exitHero(exitBrief(desk)) +
    whySection() +
    howToRead() +
    walletSection() +
    wallStreetSection(desk) +
    riskMap(desk) +
    wireSection(desk) +
    whoSection() +
    '<p class="lede">Every figure below is live: supply from the Solana mint, price from CoinGecko, pools from GeckoTerminal. For each asset, one question: of every US$100 issued on Solana, how many dollars sit where a holder could actually sell?</p>' +
    exitPanel(desk) +
    summary +
    '<ul class="facts">' +
    "<li><span>Solana supply at the CoinGecko price</span><strong>" + esc(counted ? fmtUsd(total, true) : NOT_RETURNED) + "</strong><span>" + esc(derivedNote) + "</span></li>" +
    "<li><span>CoinGecko category: Tokenized Treasuries</span><strong>" + esc(fmtUsd(treasuries?.marketCap, true)) + "</strong><span>Global category market cap, not a Solana supply.</span></li>" +
    "<li><span>Widest Solana pool gap</span><strong>" + esc(widest ? widest.symbol + " " + fmtBp(widest.gap) : NOT_RETURNED) + "</strong><span>Pool price against the CoinGecko price. Premium and discount badges mark a spread of " + SPREAD_BP + " basis points or more.</span></li></ul>" +
    failures +
    (showHolders ? "" : '<p class="quiet">Largest-account shares are not on this read. The public Solana RPCs a browser can call do not serve that scan without a key.</p>') +
    categoryOverview(desk, models) +
    signalsPanel(desk) +
    '<div class="toolbar"><label>Search <input id="desk-search" type="search" autocomplete="off" placeholder="Symbol, name, issuer"></label><div class="segment" role="group" aria-label="Category">' + chips + '</div><button type="button" data-export="csv">Download CSV</button><button type="button" data-export="json">Download JSON</button></div>' +
    '<p id="section-blurb" class="quiet"></p><p id="filter-count" class="quiet"></p><p id="filter-empty" class="quiet" hidden>No asset on this desk matches that search.</p>' +
    table + digestBlock() + "</main>";
  return main + colophon({ when: fmtWhen(desk.fetchedAt), slot: desk.slot, host: desk.rpcHost, via: source });
}

function applyFilter() {
  const table = document.getElementById("desk-table");
  if (!table) return;
  const q = filter.q.trim().toLowerCase();
  const body = table.tBodies[0];
  const domRows = [...body.rows];
  const dir = filter.dir === "asc" ? 1 : -1;
  domRows.sort((a, b) => {
    if (filter.sort === "symbol") return a.dataset.symbol.localeCompare(b.dataset.symbol) * dir;
    const av = a.dataset[filter.sort];
    const bv = b.dataset[filter.sort];
    const an = av === "" || av == null ? null : Number(av);
    const bn = bv === "" || bv == null ? null : Number(bv);
    if (an == null && bn == null) return a.dataset.symbol.localeCompare(b.dataset.symbol);
    if (an == null) return 1;
    if (bn == null) return -1;
    return (an - bn) * dir;
  });
  let shown = 0;
  for (const row of domRows) {
    body.appendChild(row);
    const groupOk = filter.group === "all" || row.dataset.group === filter.group;
    const text = row.dataset.search || "";
    const show = groupOk && (!q || text.includes(q));
    row.hidden = !show;
    if (show) shown += 1;
  }
  const empty = document.getElementById("filter-empty");
  if (empty) empty.hidden = shown !== 0;
  const count = document.getElementById("filter-count");
  if (count) count.textContent = shown + " of " + domRows.length + " assets on screen. A move of " + MOVER_PCT + "% or more is marked 24h move. CSV and JSON download these rows.";
  table.querySelectorAll("th[data-sort-col]").forEach((th) => {
    th.setAttribute("aria-sort", th.dataset.sortCol === filter.sort ? (filter.dir === "asc" ? "ascending" : "descending") : "none");
  });
  document.querySelectorAll("[data-group]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.group === filter.group ? "true" : "false"));
  const input = document.getElementById("desk-search");
  if (input && document.activeElement !== input && input.value !== filter.q) input.value = filter.q;
  const blurb = document.getElementById("section-blurb");
  if (blurb) {
    const section = SECTIONS.find((s) => s.id === filter.group);
    blurb.textContent = section ? section.standfirst : "Thirteen assets in three sections. Filtering and sorting stay in this browser. They do not call the network again.";
  }
}

export function buildNote(desk) {
  const p = [];
  p.push("This note is written when the page is opened, from the desk read at " + fmtWhen(desk.fetchedAt) + ". It uses only figures that came back. Where a source did not answer, the line says so, and nothing is filled in.");
  const cats = desk.categories.filter((c) => c.marketCap != null).map((c) => c.name + " at " + fmtUsd(c.marketCap, true) + (c.change24h == null ? "" : ", " + fmtPct(c.change24h) + " over 24 hours"));
  p.push(cats.length
    ? "CoinGecko's category screen, which is global and not a Solana supply, reported " + cats.join("; ") + ". Those market caps are not the sum of the Solana balances below."
    : "CoinGecko did not return category market caps on this read.");
  let total = 0;
  let counted = 0;
  const zeroes = [];
  for (const a of ASSETS) {
    const r = readFor(desk, a);
    if (zeroSupply(r?.supplyRaw)) {
      zeroes.push(a.symbol);
      continue;
    }
    if (!hasSupply(r?.supplyRaw)) continue;
    const v = valueAt(r?.supplyRaw ?? null, r?.decimals ?? null, r?.priceUsd ?? null);
    if (v != null) {
      total += v;
      counted += 1;
    }
  }
  if (counted) {
    const z = zeroes.length ? " " + zeroes.join(" and ") + " " + (zeroes.length === 1 ? "has" : "have") + " no tokens in issue on Solana and " + (zeroes.length === 1 ? "is" : "are") + " not in that total." : "";
    p.push("Across " + counted + " assets with both a positive Solana supply and a CoinGecko price, the Solana supply at that price was " + fmtUsd(total, true) + ". That product is labelled as derived. It is not a CoinGecko market cap." + z);
  } else {
    p.push("This read did not return both a Solana supply and a CoinGecko price for any listed asset, so there is no derived Solana total.");
  }
  const exit = exitBrief(desk);
  p.push("The exit test. " + exit.reading);
  if (exit.rows.length) {
    const over = exitRows(desk).filter((x) => x.capRatio != null && x.capRatio > 1.05);
    p.push("Ranked thinnest first: " + exit.rows.map((x) => x.asset.symbol + " " + (x.noPool ? "no Solana pool" : fmtPer100(x.cover))).join("; ") + ". Pool cover is the GeckoTerminal reserve divided by the Solana supply at the CoinGecko price." +
      (over.length ? " For " + over.map((x) => x.asset.symbol).join(", ") + ", the supply read from the Solana mint, at the CoinGecko price, was larger than the market cap CoinGecko reports. The two are different measures, and the desk does not say why they differ." : ""));
  }
  const moves = ASSETS.flatMap((a) => {
    const r = readFor(desk, a);
    return r?.change24h == null ? [] : [{ asset: a, change: r.change24h }];
  }).sort((x, y) => Math.abs(y.change) - Math.abs(x.change));
  if (moves[0]) p.push("The largest 24 hour move on this list, as reported by CoinGecko, was " + moves[0].asset.symbol + " at " + fmtPct(moves[0].change) + ".");
  const gaps = ASSETS.flatMap((a) => {
    const r = readFor(desk, a);
    const g = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
    return g == null ? [] : [{ asset: a, gap: g }];
  }).sort((x, y) => Math.abs(y.gap) - Math.abs(x.gap));
  p.push(gaps[0]
    ? "The widest gap between the Solana pool price and the CoinGecko price was " + gaps[0].asset.symbol + " at " + fmtBp(gaps[0].gap) + ". A positive gap means the pool price was above the CoinGecko price. The two prints can differ because they are different markets at one moment, not because one of them has been corrected."
    : "No Solana pool price was paired with a CoinGecko price on this read, so there is no pool gap to report.");
  const pegs = ASSETS.filter((a) => a.usdPeg != null).flatMap((a) => {
    const r = readFor(desk, a);
    const g = gapBp(r?.priceUsd ?? null, a.usdPeg);
    return g == null ? [] : [{ asset: a, gap: g }];
  }).sort((x, y) => Math.abs(y.gap) - Math.abs(x.gap));
  if (pegs[0]) p.push("Among tokens with a one-dollar reference, " + pegs[0].asset.symbol + " sat furthest from that reference, at " + fmtBp(pegs[0].gap) + " on the CoinGecko price. USDY and OUSG are left out of this comparison because their prices are not a one-dollar peg.");
  const treasuryLines = ASSETS.filter((a) => a.group === "treasury").map((a) => {
    const r = readFor(desk, a);
    const price = fmtUsd(r?.priceUsd ?? null);
    if (zeroSupply(r?.supplyRaw)) return a.symbol + "'s Solana mint has no tokens in issue. CoinGecko's price of " + price + " is not a Solana float.";
    const supply = fmtUnits(r?.supplyRaw ?? null, r?.decimals ?? null);
    const share = topShare(r?.largest?.map((x) => x.amountRaw) ?? [], r?.supplyRaw ?? null);
    const shareLine = share == null ? "" : " The largest accounts held " + fmtShare(share) + " of supply.";
    const countLine = r?.holderCount == null ? "" : " Non-zero token accounts: " + fmtCount(r.holderCount) + ".";
    return a.symbol + " supply on Solana was " + (supply === NOT_RETURNED ? "not returned" : supply) + ". CoinGecko priced it at " + price + "." + shareLine + countLine;
  });
  p.push(treasuryLines.join(" "));
  p.push("This is a research note for a media desk. It is not an offer to buy or sell any token, and it does not rank issuers.");
  const rows = ASSETS.map((a) => {
    const r = readFor(desk, a);
    const g = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
    const peg = a.usdPeg == null ? null : gapBp(r?.priceUsd ?? null, a.usdPeg);
    const noPool = r?.poolStatus === "none";
    return {
      slug: a.slug,
      symbol: a.symbol,
      change24h: fmtPct(r?.change24h),
      change7d: fmtPct(r?.change7d),
      gap: g != null ? fmtBp(g) : noPool ? "No Solana pool" : peg != null ? fmtBp(peg) + " vs peg" : NOT_RETURNED,
      solanaValue: hasSupply(r?.supplyRaw) ? fmtUsd(valueAt(r?.supplyRaw ?? null, r?.decimals ?? null, r?.priceUsd ?? null), true) : zeroSupply(r?.supplyRaw) ? "No supply on this mint" : NOT_RETURNED,
    };
  });
  return { when: fmtWhen(desk.fetchedAt), paragraphs: p, rows };
}

function notePage(desk, source) {
  const note = buildNote(desk);
  const rows = note.rows.map((r) => '<tr><th scope="row"><a href="/asset/' + r.slug + '">' + esc(r.symbol) + "</a></th><td>" + esc(r.change24h) + "</td><td>" + esc(r.change7d) + "</td><td>" + esc(r.gap) + "</td><td>" + esc(r.solanaValue) + "</td></tr>").join("");
  return '<main class="wrap" id="content" data-read="' + source + '"><p class="kicker">Weekly note</p><h1>What the desk can say</h1><p class="quiet">Auto-generated from this read. Not edited, and not a recommendation.</p><p class="meta">' + esc(note.when) + "</p>" +
    '<div class="prose">' + note.paragraphs.map((x) => "<p>" + esc(x) + "</p>").join("") + "</div>" +
    '<div class="table-scroll"><table><caption class="sr">Figures used in the note</caption><thead><tr><th scope="col">Asset</th><th scope="col">24h</th><th scope="col">7d</th><th scope="col">Gap</th><th scope="col">Solana value</th></tr></thead><tbody>' + rows + "</tbody></table></div>" + digestBlock() + "</main>" +
    colophon({ when: note.when, slot: desk.slot, host: desk.rpcHost, via: source });
}

function assetExit(asset, desk, r, ex) {
  const noPool = r?.poolStatus === "none";
  let figure = ": " + fmtPer100(ex?.cover) + " in issue on Solana sat in Solana pools";
  if (noPool) figure = " has no Solana pool on GeckoTerminal";
  else if (ex?.cover == null) figure = " pool cover was not returned";
  const exitCite = citation({ figure: asset.symbol + figure, sources: ["CoinGecko", "GeckoTerminal", "Solana mainnet"], when: fmtCiteWhen(desk.fetchedAt), url: pageUrl("/asset/" + asset.slug) });
  const slot = noPool ? '<p class="quiet">GeckoTerminal lists no Solana pool for this token.</p>' : '<p class="quiet">Reading the Solana pools from GeckoTerminal.</p>';
  return '<section class="exit" aria-labelledby="exit-title"><p class="kicker" id="exit-title">The exit test</p><h2>Can this position get out on Solana?</h2>' +
    sizeBox("Position in " + asset.symbol) +
    '<p class="reading" id="size-verdict">' + esc(sizeVerdict(r)) + "</p>" +
    '<p class="meta">' + citeButton(exitCite) + "</p>" +
    '<h3>Where it trades on Solana</h3><div id="pools-slot"' + (noPool ? "" : " data-pools") + ">" + slot + "</div></section>";
}

function exitStats(r, ex, noPool) {
  if (noPool) return [
    { label: "In pools per US$100 on Solana", value: noPool },
    { label: "24h pool volume", value: noPool },
    { label: "Reserve traded over in 24h", value: noPool },
  ];
  return [
    { label: "In pools per US$100 on Solana", value: ex?.cover == null ? NOT_RETURNED : fmtPer100(ex.cover).replace(" per US$100", "") },
    { label: "24h pool volume", value: fmtUsd(r?.poolVolume24hUsd, true) },
    { label: "Reserve traded over in 24h", value: fmtTimes(ex?.turnover) },
  ];
}

function assetPage(asset, desk, source, points, days) {
  const r = readFor(desk, asset);
  const poolGap = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
  const pegGap = asset.usdPeg == null ? null : gapBp(r?.priceUsd ?? null, asset.usdPeg);
  const share = topShare(r?.largest?.map((x) => x.amountRaw) ?? [], r?.supplyRaw ?? null);
  const zero = zeroSupply(r?.supplyRaw);
  const value = zero ? null : valueAt(r?.supplyRaw ?? null, r?.decimals ?? null, r?.priceUsd ?? null);
  const noPool = r?.poolStatus === "none" ? "No Solana pool" : null;
  const holders = !!((r?.largest && r.largest.length > 0) || r?.holderCount != null);
  const windowDays = normalizeChartDays(days);
  const spread = spreadSentence(asset, r);
  const ex = exitRows(desk).find((x) => x.asset.slug === asset.slug);
  const exitHtml = assetExit(asset, desk, r, ex);
  const stats = [
    { label: "Solana supply", value: zero ? "No supply on this mint" : fmtUnits(r?.supplyRaw ?? null, r?.decimals ?? null) },
    { label: "At the CoinGecko price", value: zero ? "Not a Solana float" : fmtUsd(value, true) },
    { label: "CoinGecko price", value: fmtUsd(r?.priceUsd) },
    { label: "24h", value: fmtPct(r?.change24h), tone: tone(r?.change24h) },
    { label: "7d", value: fmtPct(r?.change7d), tone: tone(r?.change7d) },
    { label: "Global CoinGecko market cap", value: fmtUsd(r?.globalMarketCap, true) },
    { label: "Solana pool price", value: noPool ?? fmtUsd(r?.poolPriceUsd) },
    { label: "Pool reserve", value: noPool ?? fmtUsd(r?.poolReserveUsd, true) },
    ...exitStats(r, ex, noPool),
    { label: "Pool vs CoinGecko", value: poolGap != null ? fmtBp(poolGap) : noPool ?? NOT_RETURNED, tone: tone(poolGap) },
    { label: "Vs one-dollar reference", value: asset.usdPeg == null ? "Not a dollar peg" : fmtBp(pegGap), tone: tone(pegGap) },
  ];
  if (holders) stats.push({ label: "Largest accounts' share", value: fmtShare(share) }, { label: "Non-zero token accounts", value: fmtCount(r?.holderCount) });
  const statsHtml = '<dl class="stats">' + stats.map((s) => "<div><dt>" + esc(s.label) + '</dt><dd class="' + (s.tone ?? "flat") + '">' + esc(s.value) + "</dd></div>").join("") + "</dl>";
  const accounts = r?.largest && r.largest.length
    ? '<div class="table-scroll"><table class="accounts"><caption class="sr">Largest token accounts for ' + esc(asset.symbol) + '</caption><thead><tr><th scope="col">Account</th><th scope="col">Amount</th><th scope="col">Share of supply</th></tr></thead><tbody>' +
      r.largest.map((x) => {
        const s = topShare([x.amountRaw], r?.supplyRaw ?? null);
        const units = toUnits(x.amountRaw, r?.decimals ?? null);
        return '<tr><th scope="row"><a href="https://solscan.io/account/' + esc(x.address) + '">' + esc(shortAddr(x.address)) + "</a></th><td>" +
          esc(units == null ? NOT_RETURNED : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(units)) + "</td><td>" + esc(fmtShare(s)) + "</td></tr>";
      }).join("") + "</tbody></table></div>"
    : "";
  const toggles = [7, 30, 90].map((d) => '<button type="button" data-days="' + d + '" aria-pressed="' + (d === windowDays ? "true" : "false") + '">' + d + "d</button>").join("");
  const issuer = issuerForAsset(asset);
  const issuerLink = issuer ? '<a href="/issuer/' + issuer.slug + '">' + esc(issuerLabel(issuer)) + "</a>" : esc(asset.issuer);
  const valueCite = citation({
    figure: asset.symbol + (zero ? " has no tokens in issue on Solana" : value == null ? " Solana value was not returned" : " " + fmtUsd(value, true) + " on Solana at the CoinGecko price") + ". CoinGecko price " + fmtUsd(r?.priceUsd) + ".",
    sources: ["CoinGecko", "Solana mainnet", r?.poolPriceUsd != null ? "GeckoTerminal" : ""].filter(Boolean),
    when: fmtCiteWhen(desk.fetchedAt),
    url: pageUrl("/asset/" + asset.slug),
  });
  const changed = watchAlerts[asset.slug]?.changed;
  const main = '<main class="wrap" id="content" data-read="' + source + '"><p class="kicker"><a href="/">Desk</a> · ' + issuerLink + "</p>" +
    "<h1>" + esc(asset.symbol) + '<span class="name-sub">' + esc(asset.name) + "</span></h1>" +
    (changed ? '<p class="since">Changed since the last visit in this browser.</p>' : "") +
    '<p class="lede">' + esc(asset.about) + "</p>" +
    '<p class="meta">Mint <code>' + asset.mint + "</code><br>Token program " + esc(programLabel(r?.programOwner ?? null)) + "<br>" +
    '<a href="https://www.coingecko.com/en/coins/' + asset.coinId + '">CoinGecko</a> · <a href="https://solscan.io/token/' + asset.mint + '">Solscan</a> · <a href="https://www.geckoterminal.com/solana/tokens/' + asset.mint + '">GeckoTerminal</a></p>' +
    '<p class="meta"><a href="/asset/' + asset.slug + '">/asset/' + asset.slug + '</a> <button type="button" data-copy-link>Copy link</button> ' + citeButton(valueCite) + " " + watchButton(asset.slug) + "</p><p id=\"copy-status\" class=\"quiet\" role=\"status\"></p>" +
    embedBox("/embed/asset/" + asset.slug, asset.symbol + " — Trust the Signal") +
    exitHtml + statsHtml + "<h2>CoinGecko price</h2>" +
    '<div class="segment" role="group" aria-label="Chart window">' + toggles + "</div>" +
    '<div id="chart-slot">' + (points ? chart(points, windowDays, spread) : '<p class="quiet">Reading the CoinGecko series.</p>') + "</div>" +
    (holders ? "<h2>Largest token accounts</h2>" : '<p class="quiet">Largest token accounts are not on this read. The public Solana RPCs a browser can call do not serve that scan without a key.</p>') +
    accounts +
    (holders ? '<p class="quiet">' + (r?.holderCount == null ? "These are the largest token accounts returned for this mint." : "Non-zero token accounts are accounts whose balance is above zero. The count is not unique wallets.") + "</p>" : "") +
    "</main>";
  return main + colophon({ when: fmtWhen(desk.fetchedAt), slot: desk.slot, host: desk.rpcHost, via: source });
}

function issuerPage(issuer, desk, source) {
  const label = issuerLabel(issuer);
  const models = deskModels(desk).filter((m) => m.asset.issuer === issuer.issuer);
  const all = deskModels(desk);
  let total = 0;
  let counted = 0;
  let grand = 0;
  for (const m of all) if (m.value != null) grand += m.value;
  for (const m of models) if (m.value != null) {
    total += m.value;
    counted += 1;
  }
  const share = counted && grand > 0 ? total / grand : null;
  const when = fmtCiteWhen(desk.fetchedAt);
  const cite = citation({
    figure: label + " " + (counted ? fmtUsd(total, true) : "value not returned") + " on Solana at the CoinGecko price",
    sources: ["CoinGecko", "Solana mainnet"],
    when,
    url: pageUrl("/issuer/" + issuer.slug),
  });
  const bars = models.map((m) => {
    const width = m.value != null && total > 0 ? Math.max(0, Math.min(100, (m.value / total) * 100)) : 0;
    const changed = watchAlerts[m.asset.slug]?.changed;
    return "<li><span><a href=\"/asset/" + m.asset.slug + "\">" + esc(m.asset.symbol) + "</a> " + watchButton(m.asset.slug) + (changed ? ' <span class="since">Changed since the last visit in this browser.</span>' : "") + "</span><strong>" + esc(m.value == null ? (m.zero ? "No supply on this mint" : NOT_RETURNED) : fmtUsd(m.value, true)) + "</strong>" +
      '<span class="bar" role="img" aria-label="' + esc(m.asset.symbol + " share of this issuer") + '"><span style="width:' + width.toFixed(1) + '%"></span></span></li>';
  }).join("");
  return '<main class="wrap" id="content" data-read="' + source + '"><p class="kicker"><a href="/">Desk</a> · Issuer</p><h1>' + esc(label) + "</h1>" +
    '<p class="lede">' + esc(issuer.about) + "</p>" +
    '<ul class="facts one"><li><span>On Solana, at the CoinGecko price</span><strong>' + esc(counted ? fmtUsd(total, true) : NOT_RETURNED) + "</strong><span>" +
    esc(counted + " of " + models.length + " assets priced. Share of this desk: " + (share == null ? NOT_RETURNED : fmtShare(share)) + ". Derived, not a CoinGecko market cap.") + "</span>" + citeButton(cite) + "</li></ul>" +
    '<p class="meta"><button type="button" data-copy-link data-copy-path="/issuer/' + issuer.slug + '">Copy link</button></p><p id="copy-status" class="quiet" role="status"></p>' +
    '<h2>Mints</h2><ul class="cats issuer-mints">' + bars + '</ul><p class="quiet">Each bar is that mint\'s share of this issuer\'s derived Solana value. The price chart is on the asset page.</p>' +
    digestBlock() + "</main>" + colophon({ when: fmtWhen(desk.fetchedAt), slot: desk.slot, host: desk.rpcHost, via: source });
}

function embedDeskPage(desk) {
  const brief = deskBrief(desk);
  return '<main class="wrap embed-card" id="content"><p class="kicker">30-second summary · auto-generated</p><h1>Solana Tokenisation Desk</h1><p class="reading">' + esc(exitBrief(desk).reading) + '</p><p class="reading">' + esc(brief.reading) + "</p>" +
    "<ul class=\"facts\"><li><span>Tracked on Solana</span><strong>" + esc(brief.totalText) + "</strong></li><li><span>Largest share</span><strong>" + esc(brief.shareText) + "</strong></li><li><span>Biggest 24h move</span><strong>" + esc(brief.moverText) + "</strong></li><li><span>Read</span><strong>" + esc(brief.when) + "</strong></li></ul>" +
    citeButton(citation({ figure: brief.totalText + " tokenised assets tracked on Solana", sources: ["CoinGecko", "Solana mainnet"], when: brief.when, url: pageUrl("/") })) +
    '<p class="meta"><a href="/">Open the full desk</a> · <a href="https://www.trustthesignal.media/newsletter">The Signal Dispatch</a></p></main>';
}

function embedAssetPage(asset, desk) {
  const r = readFor(desk, asset);
  const zero = zeroSupply(r?.supplyRaw);
  const value = zero ? null : valueAt(r?.supplyRaw ?? null, r?.decimals ?? null, r?.priceUsd ?? null);
  const when = fmtCiteWhen(desk.fetchedAt);
  const figure = asset.symbol + (zero ? " has no tokens in issue on Solana" : value == null ? " Solana value was not returned" : " " + fmtUsd(value, true) + " on Solana at the CoinGecko price");
  return '<main class="wrap embed-card" id="content"><p class="kicker">' + esc(issuerLabel(issuerForAsset(asset)) || asset.issuer) + "</p><h1>" + esc(asset.symbol) + "</h1>" +
    '<p class="lede">' + esc(figure) + ". CoinGecko price " + esc(fmtUsd(r?.priceUsd)) + ".</p>" +
    citeButton(citation({ figure, sources: ["CoinGecko", "Solana mainnet"], when, url: pageUrl("/asset/" + asset.slug) })) +
    '<p class="meta"><a href="/asset/' + asset.slug + '">Open ' + esc(asset.symbol) + " on the desk</a></p></main>";
}

function loadingMain(kickerHtml, title, error) {
  return '<main class="wrap" id="content" data-read="loading"><p class="kicker">' + kickerHtml + "</p><h1>" + esc(title) + "</h1>" +
    (error ? '<p class="lede">' + esc(error) + '</p><p class="quiet">Nothing has been filled in. <button type="button" onclick="location.reload()">Try again</button></p>' : '<p class="lede" data-read="loading">' + LOADING_LEDE + '</p><div class="skeleton" aria-hidden="true"><span></span><span></span><span></span></div>') + "</main>";
}

function errorBoundary() {
  return '<main class="wrap"><p class="kicker">Trust the Signal</p><h1>This read did not finish.</h1><p class="lede">The desk could not complete the request. Reload to try again. No figure is shown in place of a failed read.</p><button type="button" onclick="location.reload()">Try again</button></main>';
}

// ---------------------------------------------------------------- mount

function mount(html) {
  const root = document.getElementById("root");
  root.innerHTML = html;
}

async function start() {
  const body = document.body;
  const page = body.dataset.page;
  if (page !== "desk" && page !== "note" && page !== "asset" && page !== "issuer" && page !== "embed-desk" && page !== "embed-asset") return;
  const asset = page === "asset" || page === "embed-asset" ? ASSETS.find((a) => a.slug === body.dataset.slug) : null;
  const issuerRow = page === "issuer" ? issuerBySlug(body.dataset.slug) : null;
  if ((page === "asset" || page === "embed-asset") && !asset) return;
  if (page === "issuer" && !issuerRow) return;

  let current = null;
  let points = null;
  let pools = null;
  const render = () => {
    if (!current) return;
    try {
      if (page === "desk") {
        mount(deskPage(current.desk, current.source));
        applyFilter();
        paintWallet();
        paintWire();
      } else if (page === "note") mount(notePage(current.desk, current.source));
      else if (page === "issuer" && issuerRow) mount(issuerPage(issuerRow, current.desk, current.source));
      else if (page === "embed-desk") mount(embedDeskPage(current.desk));
      else if (page === "embed-asset" && asset) mount(embedAssetPage(asset, current.desk));
      else {
        mount(assetPage(asset, current.desk, current.source, points, chartDays));
        paintPools();
      }
    } catch (err) {
      console.error(err);
      mount(errorBoundary());
    }
  };

  const paintPools = () => {
    const slot = document.querySelector("#pools-slot[data-pools]");
    if (slot && asset && pools != null) renderPools(slot, asset, pools);
  };

  const onSize = (n) => {
    positionUsd = n;
    try {
      localStorage.setItem(SIZE_KEY, String(n));
    } catch {}
    if (page === "desk") refreshSize(current.desk);
    if (page !== "asset" || !asset) return;
    const verdict = document.getElementById("size-verdict");
    if (verdict) verdict.textContent = sizeVerdict(readFor(current.desk, asset));
    paintPools();
  };

  const loadPools = async () => {
    try {
      pools = await readTokenPools(asset.mint, browserConfig());
    } catch {
      try {
        const res = await fetch("/api/pools/" + asset.slug, { cache: "no-store" });
        const list = res.ok ? await res.json() : null;
        pools = Array.isArray(list) && list.length ? list.filter((p) => p && typeof p === "object") : "failed";
      } catch {
        pools = "failed";
      }
    }
    paintPools();
  };

  const paintChart = () => {
    const slot = document.getElementById("chart-slot");
    if (!current || !slot || !asset) return;
    slot.innerHTML = chart(points || [], chartDays, spreadSentence(asset, readFor(current.desk, asset)));
    document.querySelectorAll("[data-days]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.days) === chartDays ? "true" : "false"));
  };

  if (page === "desk") {
    fetch("/api/wire").then((r) => (r.ok ? r.json() : [])).then((items) => {
      wireItems = Array.isArray(items) ? items.filter((x) => typeof x?.title === "string" && typeof x?.link === "string" && x.link.startsWith("https://www.trustthesignal.media/")) : [];
      paintWire();
    }).catch(() => {
      wireItems = [];
      paintWire();
    });
  }

  const checkWallet = async (address) => {
    walletState = { status: "reading", address, rows: [], error: "" };
    paintWallet();
    try {
      const holdings = await readWalletHoldings(address, browserConfig());
      walletState = { status: "done", address, rows: walletExit(holdings, current?.desk), error: "" };
    } catch (err) {
      walletState = { status: "error", address, rows: [], error: (err instanceof Error ? err.message : "The wallet read failed.") + " Try again in a minute, or paste the address." };
    }
    paintWallet();
  };

  document.addEventListener("submit", (e) => {
    if (e.target?.id !== "wallet-form") return;
    e.preventDefault();
    const input = document.getElementById("wallet-input");
    checkWallet(String(input?.value || "").trim()).catch(console.error);
  });

  document.addEventListener("click", async (e) => {
    const walletBtn = e.target.closest("[data-wallet]");
    if (walletBtn) {
      const kind = walletBtn.dataset.wallet;
      const injected = globalThis.solana?.isPhantom ? globalThis.solana : null;
      const provider = kind === "solflare" ? globalThis.solflare : globalThis.phantom?.solana || injected;
      if (!provider?.connect) {
        walletState = { status: "error", address: "", rows: [], error: (kind === "solflare" ? "Solflare" : "Phantom") + " was not found in this browser. Paste the address instead." };
        paintWallet();
        return;
      }
      try {
        const resp = await provider.connect();
        const key = resp?.publicKey || provider.publicKey;
        await checkWallet(String(key?.toString?.() || ""));
      } catch {
        walletState = { status: "error", address: "", rows: [], error: "The wallet did not connect. Nothing was read." };
        paintWallet();
      }
      return;
    }
    const daysBtn = e.target.closest("[data-days]");
    if (daysBtn && asset) {
      chartDays = normalizeChartDays(daysBtn.dataset.days);
      document.querySelectorAll("[data-days]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.days) === chartDays ? "true" : "false"));
      const slot = document.getElementById("chart-slot");
      if (slot) slot.innerHTML = '<p class="quiet">Reading the ' + chartDays + "-day CoinGecko series.</p>";
      try {
        points = await getChart(asset.coinId, chartDays);
      } catch {
        points = [];
      }
      paintChart();
      return;
    }
    const groupBtn = e.target.closest("button[data-group]");
    if (groupBtn) {
      filter.group = groupBtn.dataset.group;
      applyFilter();
      return;
    }
    const sortBtn = e.target.closest("[data-sort]");
    if (sortBtn) {
      const key = sortBtn.dataset.sort;
      if (filter.sort === key) filter.dir = filter.dir === "asc" ? "desc" : "asc";
      else {
        filter.sort = key;
        filter.dir = key === "symbol" ? "asc" : "desc";
      }
      applyFilter();
      return;
    }
    const exportBtn = e.target.closest("[data-export]");
    if (exportBtn && current) {
      const rows = visibleRows();
      if (exportBtn.dataset.export === "csv") {
        const lines = [EXPORT_KEYS.join(",")].concat(rows.map((row) => EXPORT_KEYS.map((key) => csvCell(row[key])).join(",")));
        download("solana-tokenisation-desk.csv", lines.join("\n"), "text/csv;charset=utf-8");
      } else {
        download("solana-tokenisation-desk.json", JSON.stringify(rows, null, 2), "application/json");
      }
      return;
    }
    const citeBtn = e.target.closest("[data-cite]");
    if (citeBtn) {
      const text = citeBtn.dataset.cite || "";
      const status = citeBtn.nextElementSibling;
      try {
        await navigator.clipboard.writeText(text);
        if (status) status.textContent = "Citation copied.";
      } catch {
        if (status) status.textContent = text;
      }
      return;
    }
    const watchBtn = e.target.closest("[data-watch]");
    if (watchBtn && current) {
      toggleWatch(watchBtn.dataset.watch, current.desk);
      render();
      return;
    }
    const embedBtn = e.target.closest("[data-embed]");
    if (embedBtn) {
      const code = '<iframe src="' + pageUrl(embedBtn.dataset.embed) + '" title="' + (embedBtn.dataset.embedTitle || "Trust the Signal") + '" width="640" height="420" style="border:1px solid #d9d3c7"></iframe>';
      const slot = document.getElementById("embed-code");
      if (slot) {
        slot.hidden = false;
        slot.textContent = code;
      }
      try {
        await navigator.clipboard.writeText(code);
        if (slot) slot.insertAdjacentHTML("afterend", "");
      } catch {
        if (slot) slot.hidden = false;
      }
      return;
    }
    const copy = e.target.closest("[data-copy-link]");
    if (copy) {
      const url = pageUrl(copy.dataset.copyPath || ("/asset/" + (asset ? asset.slug : "")));
      const status = document.getElementById("copy-status");
      try {
        await navigator.clipboard.writeText(url);
        if (status) status.textContent = "Link copied.";
      } catch {
        if (status) status.textContent = url;
      }
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "size-input") {
      const n = Number(e.target.value);
      if (Number.isFinite(n) && n > 0 && current) onSize(n);
      return;
    }
    if (e.target.id !== "desk-search") return;
    filter.q = e.target.value;
    applyFilter();
  });

  if (page === "asset" && asset) {
    loadPools().catch(console.error);
    getChart(asset.coinId, chartDays)
      .then((p) => { points = p; })
      .catch(() => { points = []; })
      .then(() => paintChart());
  }

  const noteSupply = (desk) => {
    if (!hasFigures(desk)) return;
    if (page === "desk") noteWatch(desk, ASSETS.map((a) => a.slug));
    else if (page === "asset" && asset) noteWatch(desk, [asset.slug]);
    else if (page === "issuer" && issuerRow) noteWatch(desk, assetsForIssuer(issuerRow).map((a) => a.slug));
    if (supplyNoted) return;
    supplyNoted = true;
    supplyNote = recallSupply(desk);
  };

  try {
    const read = await getDesk((first) => {
      if (hasFigures(first)) {
        noteSupply(first);
        current = { desk: first, source: "browser" };
        render();
      }
    });
    noteSupply(read.desk);
    current = read;
    render();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "The desk could not be read.";
    if (page === "desk" || page === "embed-desk") mount(loadingMain("Solana · Tokenisation", "Solana Tokenisation Desk", msg));
    else if (page === "note") mount(loadingMain("Weekly note", "What the desk can say", msg));
    else if (page === "issuer" && issuerRow) mount(loadingMain("Issuer", issuerLabel(issuerRow), msg));
    else if (asset) mount(loadingMain('<a href="/">Desk</a> · ' + esc(asset.issuer), asset.symbol, msg));
    else mount(loadingMain("Desk", "This read did not finish.", msg));
  }
}

start();
