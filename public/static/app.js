// Solana Tokenisation Desk: browser renderer.
// Reads CoinGecko, GeckoTerminal and Solana from the visitor's browser (see /method for why),
// falls back to /api/desk on the Worker, and renders the desk, the weekly note or an asset page.
import {
  ASSETS, SECTIONS, NOT_RETURNED, browserConfig, readDesk, readChart, hasFigures, hasSupply, zeroSupply,
  fmtWhen, fmtDay, fmtUsd, fmtUnits, fmtPct, fmtBp, fmtShare, fmtCount, toUnits, valueAt, gapBp, topShare, tone, programLabel,
} from "./core.js";

const READ_KEY = "tts-desk-read-v3";
const READ_TTL = 480000; // about eight minutes
const CHART_TTL = 900000;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const shortAddr = (a) => (a.length <= 12 ? a : a.slice(0, 4) + "..." + a.slice(-4));
const LOADING_LEDE = "Reading CoinGecko and Solana in this browser. Figures appear when a source answers. Nothing is filled in ahead of that.";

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
  // The browser read returned no prices and no supplies: ask the Worker.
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

async function getChart(coinId) {
  const key = "tts-chart-" + coinId;
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.points?.length > 1 && Date.now() - saved.savedAt < CHART_TTL) return saved.points;
    }
  } catch {}
  let points = [];
  try {
    points = await readChart(coinId, browserConfig());
  } catch {
    points = [];
  }
  if (points.length < 2) {
    try {
      const res = await fetch("/api/chart/" + encodeURIComponent(coinId), { cache: "no-store" });
      if (res.ok) points = await res.json();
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

// ---------------------------------------------------------------- shared pieces

function colophon({ when, slot, host, via }) {
  const readLine = when
    ? "<p>Read at " + esc(when) + (slot ? ". Slot " + new Intl.NumberFormat("en-GB").format(slot) : "") + "." +
      (via === "browser" ? " Taken in this browser, not from the worker address." : "") +
      (via === "server" ? " Taken by the server, after the browser read did not return figures." : "") + "</p>"
    : "";
  return '<footer class="colophon"><div><p>Market figures from the <a href="https://www.coingecko.com/" rel="noopener noreferrer">CoinGecko API</a>. ' +
    'Solana pool prices from <a href="https://www.geckoterminal.com/" rel="noopener noreferrer">GeckoTerminal</a>, CoinGecko\'s public on-chain API. ' +
    "Supply and token accounts from Solana mainnet" + (host ? " via " + esc(host) : "") + ".</p>" + readLine + "</div>" +
    "<p>A derived figure is labelled as derived. This desk is a research view. It is not an offer, a solicitation or a trading venue.</p>" +
    "<p>Built in December 2026 as new work for the Long Tail hackathon, Analytics, Data and Media.</p></footer>";
}

function chart(points) {
  if (points.length < 2) return '<p class="quiet">CoinGecko did not return a seven-day series on this read.</p>';
  const prices = points.map((p) => p.price);
  let lo = Math.min(...prices);
  let hi = Math.max(...prices);
  const mid = (lo + hi) / 2;
  const minSpan = Math.max(0.004 * Math.abs(mid), 2e-4); // keep a flat stablecoin line from looking volatile
  if (hi - lo < minSpan) {
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
  }
  const d = points
    .map((p, i) => (i === 0 ? "M" : "L") + (12 + (i / (points.length - 1)) * 696).toFixed(1) + "," + (12 + (1 - (p.price - lo) / (hi - lo)) * 196).toFixed(1))
    .join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  return '<figure class="chart"><svg viewBox="0 0 720 220" role="img" aria-label="Seven-day CoinGecko price"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6"></path></svg>' +
    "<figcaption><span>" + esc(fmtDay(first.t)) + " " + esc(fmtUsd(first.price)) + "</span><span>" + esc(fmtDay(last.t)) + " " + esc(fmtUsd(last.price)) + "</span></figcaption></figure>";
}

function assetTable(assets, reads, showHolders) {
  const rows = assets.map((a) => {
    const r = reads.find((x) => x.slug === a.slug);
    const change = r?.change24h ?? null;
    const poolGap = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
    const pegGap = a.usdPeg == null ? null : gapBp(r?.priceUsd ?? null, a.usdPeg);
    const share = topShare(r?.largest?.map((x) => x.amountRaw) ?? [], r?.supplyRaw ?? null);
    const positive = hasSupply(r?.supplyRaw);
    const zero = zeroSupply(r?.supplyRaw);
    const value = positive ? valueAt(r?.supplyRaw ?? null, r?.decimals ?? null, r?.priceUsd ?? null) : null;
    const noPool = r?.poolStatus === "none";
    const gapTone = poolGap ?? (noPool ? null : pegGap);
    const gapText = poolGap != null ? fmtBp(poolGap) : noPool && pegGap != null ? fmtBp(pegGap) + " vs $1" : noPool ? "No Solana pool" : pegGap != null ? fmtBp(pegGap) + " vs $1" : NOT_RETURNED;
    const gapSub = poolGap != null ? "Pool vs CoinGecko" : noPool && pegGap != null ? "No Solana pool. CoinGecko vs $1" : noPool ? "GeckoTerminal has no pool" : a.usdPeg != null ? "CoinGecko vs peg" : "Pool price not returned";
    const holders = showHolders
      ? '<td>' + esc(fmtShare(share)) + '<span class="sub">' +
        esc(r?.holderCount != null ? fmtCount(r.holderCount) + " non-zero accounts" : r?.largest?.length ? r.largest.length + " largest accounts" : "Not on this read") + "</span></td>"
      : "";
    return '<tr><th scope="row"><a href="/asset/' + a.slug + '">' + esc(a.symbol) + '</a><span class="sub">' + esc(a.name) + "<br>" + esc(a.issuer) + "</span></th>" +
      "<td>" + esc(zero ? "No supply on this mint" : fmtUnits(r?.supplyRaw ?? null, r?.decimals ?? null)) +
      '<span class="sub">' + esc(zero ? "No tokens in issue on Solana" : "At CoinGecko price " + fmtUsd(value, true)) + "</span></td>" +
      "<td>" + esc(fmtUsd(r?.priceUsd)) + '<span class="sub">Global cap ' + esc(fmtUsd(r?.globalMarketCap, true)) + "</span></td>" +
      '<td class="' + tone(change) + '">' + esc(fmtPct(change)) + "</td>" +
      '<td class="' + tone(gapTone) + '">' + esc(gapText) + '<span class="sub">' + esc(gapSub) + "</span></td>" + holders + "</tr>";
  });
  return '<div class="table-scroll"><table><caption class="sr">Assets in this section</caption><thead><tr>' +
    '<th scope="col">Asset</th><th scope="col">Solana supply</th><th scope="col">CoinGecko</th><th scope="col">24h</th><th scope="col">Pool gap</th>' +
    (showHolders ? '<th scope="col">Largest accounts</th>' : "") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
}

const readFor = (desk, asset) => desk.assets.find((r) => r.slug === asset.slug);

// ---------------------------------------------------------------- pages

function deskPage(desk, source) {
  let total = 0;
  let counted = 0;
  const zeroes = [];
  let widest = null;
  const showHolders = desk.assets.some((r) => (r.largest && r.largest.length > 0) || r.holderCount != null);
  for (const a of ASSETS) {
    const r = readFor(desk, a);
    if (zeroSupply(r?.supplyRaw)) zeroes.push(a.symbol);
    if (!hasSupply(r?.supplyRaw)) continue;
    const v = valueAt(r?.supplyRaw ?? null, r?.decimals ?? null, r?.priceUsd ?? null);
    if (v != null) {
      total += v;
      counted += 1;
    }
    const g = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
    if (g != null && (widest == null || Math.abs(g) > Math.abs(widest.gap))) widest = { symbol: a.symbol, gap: g };
  }
  const treasuries = desk.categories.find((c) => c.id === "tokenized-treasuries");
  const derivedNote = zeroes.length
    ? "Derived from " + counted + " assets with tokens in issue. " + zeroes.join(" and ") + " " + (zeroes.length === 1 ? "has" : "have") + " no supply on Solana and " + (zeroes.length === 1 ? "is" : "are") + " not included."
    : "Derived. " + counted + " of " + ASSETS.length + " assets returned both figures.";
  const failures = desk.failures.length
    ? '<section class="notice" aria-label="Read notes"><p>Some sources did not answer in full.</p><ul>' + desk.failures.map((f) => "<li>" + esc(f) + "</li>").join("") + "</ul></section>"
    : "";
  const sections = SECTIONS.map((s) =>
    '<section class="section" aria-labelledby="' + s.id + '"><div class="section-head"><p class="numeral">' + s.numeral + '</p><div><h2 id="' + s.id + '">' + esc(s.title) + "</h2><p>" + esc(s.standfirst) + "</p></div></div>" +
    assetTable(ASSETS.filter((a) => a.group === s.id), desk.assets, showHolders) + "</section>").join("");
  const main = '<main class="wrap" id="content" data-read="' + source + '"><p class="kicker">Solana · Tokenisation</p><h1>Solana Tokenisation Desk</h1>' +
    '<p class="lede">A research desk for tokenised treasuries, tokenised equities and stablecoins on Solana. CoinGecko supplies the price. The chain supplies the supply and the largest token accounts. Where a Solana pool price exists, the desk shows the gap against the CoinGecko price.</p>' +
    '<ul class="facts">' +
    "<li><span>Solana supply at the CoinGecko price</span><strong>" + esc(counted ? fmtUsd(total, true) : NOT_RETURNED) + "</strong><span>" + esc(derivedNote) + "</span></li>" +
    "<li><span>CoinGecko category: Tokenized Treasuries</span><strong>" + esc(fmtUsd(treasuries?.marketCap, true)) + "</strong><span>Global category market cap, not a Solana supply.</span></li>" +
    "<li><span>Widest Solana pool gap</span><strong>" + esc(widest ? widest.symbol + " " + fmtBp(widest.gap) : NOT_RETURNED) + "</strong><span>Pool price against the CoinGecko price.</span></li></ul>" +
    failures +
    (showHolders ? "" : '<p class="quiet">Largest-account shares are not on this read. The public Solana RPCs a browser can call do not serve that scan without a key.</p>') +
    sections + "</main>";
  return main + colophon({ when: fmtWhen(desk.fetchedAt), slot: desk.slot, host: desk.rpcHost, via: source });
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
  return '<main class="wrap" id="content" data-read="' + source + '"><p class="kicker">Weekly note</p><h1>What the desk can say</h1><p class="meta">' + esc(note.when) + "</p>" +
    '<div class="prose">' + note.paragraphs.map((x) => "<p>" + esc(x) + "</p>").join("") + "</div>" +
    '<div class="table-scroll"><table><caption class="sr">Figures used in the note</caption><thead><tr><th scope="col">Asset</th><th scope="col">24h</th><th scope="col">7d</th><th scope="col">Gap</th><th scope="col">Solana value</th></tr></thead><tbody>' + rows + "</tbody></table></div></main>" +
    colophon({ when: note.when, slot: desk.slot, host: desk.rpcHost, via: source });
}

function assetPage(asset, desk, source, points) {
  const r = readFor(desk, asset);
  const poolGap = gapBp(r?.poolPriceUsd ?? null, r?.priceUsd ?? null);
  const pegGap = asset.usdPeg == null ? null : gapBp(r?.priceUsd ?? null, asset.usdPeg);
  const share = topShare(r?.largest?.map((x) => x.amountRaw) ?? [], r?.supplyRaw ?? null);
  const zero = zeroSupply(r?.supplyRaw);
  const value = zero ? null : valueAt(r?.supplyRaw ?? null, r?.decimals ?? null, r?.priceUsd ?? null);
  const noPool = r?.poolStatus === "none" ? "No Solana pool" : null;
  const holders = !!((r?.largest && r.largest.length > 0) || r?.holderCount != null);
  const stats = [
    { label: "Solana supply", value: zero ? "No supply on this mint" : fmtUnits(r?.supplyRaw ?? null, r?.decimals ?? null) },
    { label: "At the CoinGecko price", value: zero ? "Not a Solana float" : fmtUsd(value, true) },
    { label: "CoinGecko price", value: fmtUsd(r?.priceUsd) },
    { label: "24h", value: fmtPct(r?.change24h), tone: tone(r?.change24h) },
    { label: "7d", value: fmtPct(r?.change7d), tone: tone(r?.change7d) },
    { label: "Global CoinGecko market cap", value: fmtUsd(r?.globalMarketCap, true) },
    { label: "Solana pool price", value: noPool ?? fmtUsd(r?.poolPriceUsd) },
    { label: "Pool reserve", value: noPool ?? fmtUsd(r?.poolReserveUsd, true) },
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
  const main = '<main class="wrap" id="content" data-read="' + source + '"><p class="kicker"><a href="/">Desk</a> · ' + esc(asset.issuer) + "</p>" +
    "<h1>" + esc(asset.symbol) + '<span class="name-sub">' + esc(asset.name) + "</span></h1>" +
    '<p class="lede">' + esc(asset.about) + "</p>" +
    '<p class="meta">Mint <code>' + asset.mint + "</code><br>Token program " + esc(programLabel(r?.programOwner ?? null)) + "<br>" +
    '<a href="https://www.coingecko.com/en/coins/' + asset.coinId + '">CoinGecko</a> · <a href="https://solscan.io/token/' + asset.mint + '">Solscan</a> · <a href="https://www.geckoterminal.com/solana/tokens/' + asset.mint + '">GeckoTerminal</a></p>' +
    statsHtml + "<h2>Seven days</h2>" +
    '<div id="chart-slot">' + (points ? chart(points) : '<p class="quiet">Reading the seven-day CoinGecko series.</p>') + "</div>" +
    (holders ? "<h2>Largest token accounts</h2>" : '<p class="quiet">Largest token accounts are not on this read. The public Solana RPCs a browser can call do not serve that scan without a key.</p>') +
    accounts +
    (holders ? '<p class="quiet">' + (r?.holderCount == null ? "These are the largest token accounts returned for this mint." : "Non-zero token accounts are accounts whose balance is above zero. The count is not unique wallets.") + "</p>" : "") +
    "</main>";
  return main + colophon({ when: fmtWhen(desk.fetchedAt), slot: desk.slot, host: desk.rpcHost, via: source });
}

function loadingMain(kickerHtml, title, error) {
  return '<main class="wrap" id="content" data-read="loading"><p class="kicker">' + kickerHtml + "</p><h1>" + esc(title) + "</h1>" +
    (error ? '<p class="lede">' + esc(error) + "</p>" : '<p class="lede" data-read="loading">' + LOADING_LEDE + "</p>") + "</main>";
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
  if (page !== "desk" && page !== "note" && page !== "asset") return;
  const asset = page === "asset" ? ASSETS.find((a) => a.slug === body.dataset.slug) : null;
  if (page === "asset" && !asset) return;

  let current = null; // { desk, source }
  let points = null;
  const render = () => {
    if (!current) return;
    try {
      if (page === "desk") mount(deskPage(current.desk, current.source));
      else if (page === "note") mount(notePage(current.desk, current.source));
      else mount(assetPage(asset, current.desk, current.source, points));
    } catch (err) {
      console.error(err);
      mount(errorBoundary());
    }
  };

  if (asset) {
    getChart(asset.coinId)
      .then((p) => { points = p; })
      .catch(() => { points = []; })
      .then(() => {
        const slot = document.getElementById("chart-slot");
        if (current && slot) slot.innerHTML = chart(points);
      });
  }

  try {
    const read = await getDesk((first) => {
      if (hasFigures(first)) {
        current = { desk: first, source: "browser" };
        render();
      }
    });
    current = read;
    render();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "The desk could not be read.";
    if (page === "desk") mount(loadingMain("Solana · Tokenisation", "Solana Tokenisation Desk", msg).replace("</main>", '<p class="quiet">Not returned.</p></main>'));
    else if (page === "note") mount(loadingMain("Weekly note", "What the desk can say", msg));
    else mount(loadingMain('<a href="/">Desk</a> · ' + esc(asset.issuer), asset.symbol, msg));
  }
}

start();
