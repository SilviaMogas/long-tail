// Solana Tokenisation Desk: shared read logic.
// Runs in the visitor's browser (public/static/app.js) and on the server
// (src/routes.js, from the Cloudflare Worker or the Vercel Function) for the
// fallback routes. No figure is hardcoded: every number comes from CoinGecko,
// GeckoTerminal or Solana mainnet at read time. When a source is silent the
// page says "Not returned".

export const NOT_RETURNED = "Not returned";

export const SPL_TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export const BROWSER_RPC_URL = "https://solana-rpc.publicnode.com";
export const SERVER_RPC_URL = "https://api.mainnet-beta.solana.com";

const USER_AGENT = "TrustTheSignalDesk/0.1 (editorial research)";

export const SECTIONS = [
  {
    id: "treasury",
    numeral: "01",
    title: "Treasuries",
    standfirst:
      "Tokenised funds and notes linked to short-dated US government debt. BUIDL is read against a one-dollar share price. USDY and OUSG are not pegged at one dollar. OUSG's Solana mint is listed even when it has no tokens in issue.",
  },
  {
    id: "equity",
    numeral: "02",
    title: "Tokenised equities",
    standfirst:
      "Backed xStocks on Solana. The pool column is the GeckoTerminal price on Solana. The gap is that price against the CoinGecko price, in basis points.",
  },
  {
    id: "stablecoin",
    numeral: "03",
    title: "Stablecoins",
    standfirst:
      "Dollar tokens on Solana, read against a one-dollar reference. The peg gap uses the CoinGecko USD price. It is not a statement about reserves.",
  },
];

// The 13 assets on the desk. Each mint is the Solana address CoinGecko returned in
// platforms.solana for that coin on 12 December 2026 (USDY/OUSG match Ondo, BUIDL matches BlackRock).
// census: "try" = small account set, scan token accounts with getProgramAccounts on the server read;
//         "skip-large" = account set too large for a page read.
export const ASSETS = [
  { slug: "buidl", symbol: "BUIDL", name: "BlackRock USD Institutional Digital Liquidity Fund", issuer: "BlackRock", group: "treasury", coinId: "blackrock-usd-institutional-digital-liquidity-fund", mint: "GyWgeqpy5GueU2YbkE8xqUeVEokCMMCEeUrfbtMw6phr", usdPeg: 1, census: "try",
    about: "BlackRock publishes this mint for BUIDL on Solana. The share price is managed around one dollar. The token is permissioned. When GeckoTerminal has no Solana pool, the page says so. That is not a price of zero." },
  { slug: "usdy", symbol: "USDY", name: "Ondo US Dollar Yield", issuer: "Ondo", group: "treasury", coinId: "ondo-us-dollar-yield", mint: "A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6", usdPeg: null, census: "try",
    about: "Ondo describes USDY as a yield-bearing note. The token price is not a fixed one-dollar peg, so this desk does not score it as a depeg." },
  { slug: "ousg", symbol: "OUSG", name: "Ondo Short-Term US Government Treasuries", issuer: "Ondo", group: "treasury", coinId: "ousg", mint: "i7u4r16TcsJTgq1kAG8opmVZyVnAKBwLKu6ZPMwzxNc", usdPeg: null, census: "try",
    about: "OUSG is Ondo's short-term US government bond fund token. This Solana mint is the address Ondo and CoinGecko publish. When its supply is zero, no tokens are in issue on Solana. The CoinGecko price is the asset's price, not a Solana float." },
  { slug: "spyx", symbol: "SPYx", name: "SP500 xStock", issuer: "Backed", group: "equity", coinId: "sp500-xstock", mint: "XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W", usdPeg: null, census: "skip-large",
    about: "Tokenised S&P 500 exposure from Backed's xStocks. The reference on this desk is the CoinGecko price of the token, not a separate equity-exchange print. A full token-account scan is not run: the account set is too large for a public RPC page read." },
  { slug: "qqqx", symbol: "QQQx", name: "Nasdaq xStock", issuer: "Backed", group: "equity", coinId: "nasdaq-xstock", mint: "Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ", usdPeg: null, census: "skip-large",
    about: "Tokenised Nasdaq-100 exposure from Backed's xStocks. The pool gap compares two token prices, both from CoinGecko's public data." },
  { slug: "nvdax", symbol: "NVDAx", name: "NVIDIA xStock", issuer: "Backed", group: "equity", coinId: "nvidia-xstock", mint: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh", usdPeg: null, census: "skip-large",
    about: "Tokenised NVIDIA exposure from Backed's xStocks, issued on Solana at the mint CoinGecko lists for this coin." },
  { slug: "tslax", symbol: "TSLAx", name: "Tesla xStock", issuer: "Backed", group: "equity", coinId: "tesla-xstock", mint: "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB", usdPeg: null, census: "skip-large",
    about: "Tokenised Tesla exposure from Backed's xStocks." },
  { slug: "aaplx", symbol: "AAPLx", name: "Apple xStock", issuer: "Backed", group: "equity", coinId: "apple-xstock", mint: "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", usdPeg: null, census: "skip-large",
    about: "Tokenised Apple exposure from Backed's xStocks." },
  { slug: "msftx", symbol: "MSFTx", name: "Microsoft xStock", issuer: "Backed", group: "equity", coinId: "microsoft-xstock", mint: "XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX", usdPeg: null, census: "skip-large",
    about: "Tokenised Microsoft exposure from Backed's xStocks." },
  { slug: "googlx", symbol: "GOOGLx", name: "Alphabet xStock", issuer: "Backed", group: "equity", coinId: "alphabet-xstock", mint: "XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN", usdPeg: null, census: "skip-large",
    about: "Tokenised Alphabet exposure from Backed's xStocks." },
  { slug: "usdc", symbol: "USDC", name: "USDC", issuer: "Circle", group: "stablecoin", coinId: "usd-coin", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", usdPeg: 1, census: "skip-large",
    about: "Circle's US dollar stablecoin on Solana. A full holder census is not requested: the public RPC cannot return every USDC token account in a page read. The holder figure is the share in the largest accounts." },
  { slug: "usdt", symbol: "USDT", name: "Tether USD", issuer: "Tether", group: "stablecoin", coinId: "tether", mint: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", usdPeg: 1, census: "skip-large",
    about: "Tether's US dollar stablecoin on Solana. Holder data on this desk is the largest token accounts, not a full census." },
  { slug: "pyusd", symbol: "PYUSD", name: "PayPal USD", issuer: "PayPal", group: "stablecoin", coinId: "paypal-usd", mint: "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo", usdPeg: 1, census: "skip-large",
    about: "PayPal USD on Solana, read against a one-dollar reference." },
];

// CoinGecko categories used for context on the desk and in the weekly note.
export const CATEGORY_IDS = ["tokenized-treasuries", "tokenized-stock", "xstocks-ecosystem", "stablecoins"];

// Issuers already on the asset list. `with` is the partner named beside them
// (Securitize for BUIDL, xStocks for Backed, Paxos for PYUSD). Grouping uses `issuer`.
export const ISSUERS = [
  { slug: "blackrock", name: "BlackRock", with: "Securitize", issuer: "BlackRock", about: "BUIDL on this desk is the mint BlackRock publishes for Solana. Securitize is the tokenization partner named for that fund. This page adds up only the mints listed here." },
  { slug: "ondo", name: "Ondo", with: "", issuer: "Ondo", about: "USDY and OUSG are the Ondo mints on this desk. USDY is not scored as a one-dollar peg. OUSG stays on the list when the Solana mint has no tokens in issue." },
  { slug: "backed", name: "Backed", with: "xStocks", issuer: "Backed", about: "These are Backed's xStocks on Solana. The pool gap compares two token prices. It is not a print from an equity exchange." },
  { slug: "circle", name: "Circle", with: "", issuer: "Circle", about: "USDC is Circle's dollar token on Solana. The peg gap is the CoinGecko price against one dollar. It is not a statement about reserves." },
  { slug: "tether", name: "Tether", with: "", issuer: "Tether", about: "USDT is Tether's dollar token on Solana, read against a one-dollar reference. A holder figure, when it is present, is the largest accounts, not a full census." },
  { slug: "paypal", name: "PayPal", with: "Paxos", issuer: "PayPal", about: "PYUSD on this desk is PayPal USD. Paxos is the issuer named for that token. The peg gap uses the CoinGecko price against one dollar." },
];

export function issuerBySlug(slug) {
  return ISSUERS.find((i) => i.slug === slug) || null;
}

export function issuerForAsset(asset) {
  return ISSUERS.find((i) => i.issuer === asset.issuer) || null;
}

export function issuerLabel(row) {
  if (!row) return "";
  return row.with ? row.name + " / " + row.with : row.name;
}

export function assetsForIssuer(row) {
  return ASSETS.filter((a) => a.issuer === row.issuer);
}

/** Compact UTC stamp for a citation, e.g. "14 Dec 2026 18:40 UTC". */
export function fmtCiteWhen(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return NOT_RETURNED;
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d).replace(/,/g, "");
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" }).format(d);
  return date + " " + time + " UTC";
}

/** Ready-to-paste citation. Sources are named, and the line is not a recommendation. */
export function citation({ figure, sources, when, url }) {
  const src = (sources || []).filter(Boolean).join(" & ");
  return figure + " — Trust the Signal Solana Tokenisation Desk, data " + src + ", " + when + ", " + url;
}

/**
 * Four figures for the 30-second summary, plus one plain reading.
 * Derived value is supply times the CoinGecko price. Missing inputs stay out of the total.
 */
export function deskBrief(desk) {
  const assets = Array.isArray(desk?.assets) ? desk.assets : [];
  const bySlug = new Map(assets.map((r) => [r.slug, r]));
  let total = 0;
  let counted = 0;
  const byGroup = { treasury: 0, equity: 0, stablecoin: 0 };
  const groupCount = { treasury: 0, equity: 0, stablecoin: 0 };
  let mover = null;
  for (const a of ASSETS) {
    const r = bySlug.get(a.slug);
    if (hasSupply(r?.supplyRaw)) {
      const v = valueAt(r.supplyRaw, r.decimals, r.priceUsd);
      if (v != null) {
        total += v;
        counted += 1;
        byGroup[a.group] += v;
        groupCount[a.group] += 1;
      }
    }
    if (r?.change24h != null && (mover == null || Math.abs(r.change24h) > Math.abs(mover.change))) mover = { symbol: a.symbol, change: r.change24h };
  }
  const groups = [
    { id: "treasury", label: "Treasuries" },
    { id: "equity", label: "xStocks" },
    { id: "stablecoin", label: "Stablecoins" },
  ];
  let top = null;
  for (const g of groups) {
    if (!groupCount[g.id]) continue;
    const share = total > 0 ? byGroup[g.id] / total : null;
    if (share != null && (top == null || share > top.share)) top = { label: g.label, share, value: byGroup[g.id] };
  }
  const when = fmtCiteWhen(desk?.fetchedAt);
  const totalText = counted ? fmtUsd(total, true) : NOT_RETURNED;
  const shareText = top ? top.label + " " + fmtShare(top.share) : NOT_RETURNED;
  const moverText = mover ? mover.symbol + " " + fmtPct(mover.change) : NOT_RETURNED;
  let reading;
  if (!counted && !mover) reading = "This read did not return a derived Solana value or a 24 hour move. Nothing has been filled in. This is not a recommendation.";
  else if (!counted) reading = "CoinGecko reported a 24 hour move, and the chain did not return a supply that could be priced, so there is no Solana total on this read. This is not a recommendation.";
  else reading = "The derived value of tokens in issue on Solana, at the CoinGecko price, was " + totalText + " across " + counted + " assets" + (top ? ", with " + top.label.toLowerCase() + " the largest share at " + fmtShare(top.share) : "") + (mover ? ". The largest 24 hour move was " + mover.symbol + " at " + fmtPct(mover.change) + ", as CoinGecko reported it" : "") + ". This is not a recommendation.";
  return { total, counted, totalText, top, shareText, mover, moverText, when, reading, fetchedAt: desk?.fetchedAt || null };
}

function xmlEscape(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
}

/** Atom feed of the weekly note and the notable lines from one read. */
export function atomFeed(desk, origin) {
  const base = origin || "";
  const brief = deskBrief(desk);
  const updated = desk?.fetchedAt && !Number.isNaN(new Date(desk.fetchedAt).getTime()) ? new Date(desk.fetchedAt).toISOString() : new Date().toISOString();
  const items = [
    { id: base + "/note#" + updated, title: "Weekly note — what the desk can say", href: base + "/note", summary: brief.reading },
    { id: base + "/#" + updated + "-total", title: "Derived Solana value on this desk", href: base + "/", summary: brief.totalText + " tokenised assets tracked on Solana, derived from supply times the CoinGecko price. " + brief.reading },
  ];
  const exit = exitBrief(desk);
  if (exit.rows.length) items.push({ id: base + "/#" + updated + "-exit", title: "The exit test: pool reserves against Solana supply", href: base + "/", summary: exit.reading + " Auto-generated." });
  if (brief.mover) items.push({ id: base + "/#" + updated + "-mover", title: "Largest 24 hour move: " + brief.mover.symbol, href: base + "/", summary: brief.mover.symbol + " moved " + fmtPct(brief.mover.change) + " in 24 hours, as CoinGecko reported it. Auto-generated. Not a recommendation." });
  const body = items.map((item) => "  <entry>\n    <title>" + xmlEscape(item.title) + "</title>\n    <link href=\"" + xmlEscape(item.href) + "\"/>\n    <id>" + xmlEscape(item.id) + "</id>\n    <updated>" + xmlEscape(updated) + "</updated>\n    <summary>" + xmlEscape(item.summary) + "</summary>\n  </entry>").join("\n");
  return "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<feed xmlns=\"http://www.w3.org/2005/Atom\">\n  <title>Trust the Signal — Solana Tokenisation Desk</title>\n  <subtitle>Auto-generated from the public read. Not a recommendation.</subtitle>\n  <author><name>Trust the Signal</name></author>\n  <link href=\"" + xmlEscape(base + "/feed.xml") + "\" rel=\"self\"/>\n  <link href=\"" + xmlEscape(base + "/") + "\"/>\n  <updated>" + xmlEscape(updated) + "</updated>\n  <id>" + xmlEscape(base + "/feed.xml") + "</id>\n" + body + "\n</feed>\n";
}

// ---------------------------------------------------------------- formatting

export function isNum(a) {
  return typeof a === "number" && Number.isFinite(a);
}

export function fmtWhen(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return NOT_RETURNED;
  const s = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", hourCycle: "h23" }).format(d);
  return s + " UTC";
}

export function fmtDay(t) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(t));
}

export function fmtUsd(a, compact = false) {
  if (!isNum(a)) return NOT_RETURNED;
  if (compact && Math.abs(a) >= 1e3) {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: "USD", notation: "compact", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(a);
  }
  const abs = Math.abs(a);
  const digits = abs >= 1e3 ? 0 : abs === 0 || abs >= 100 ? 2 : abs >= 1 ? 4 : 6;
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(a);
}

export function fmtUnits(raw, decimals) {
  const n = toUnits(raw, decimals);
  if (!isNum(n)) return NOT_RETURNED;
  const digits = n >= 1e6 ? 0 : 2;
  return new Intl.NumberFormat("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

export function fmtPct(a) {
  if (!isNum(a)) return NOT_RETURNED;
  return new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero" }).format(a) + "%";
}

export function fmtBp(a) {
  if (!isNum(a)) return NOT_RETURNED;
  return new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" }).format(a) + " bp";
}

export function fmtShare(a) {
  return isNum(a) ? new Intl.NumberFormat("en-GB", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(a) : NOT_RETURNED;
}

export function fmtCount(a) {
  return isNum(a) ? new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(a) : NOT_RETURNED;
}

// ---------------------------------------------------------------- derived figures

/** Raw supply string is a positive integer. */
export function hasSupply(raw) {
  return !!raw && /^[0-9]+$/.test(raw) && !/^0+$/.test(raw);
}

/** Raw supply string is exactly zero (e.g. OUSG on Solana). */
export function zeroSupply(raw) {
  return !!raw && /^0+$/.test(raw);
}

/** Raw integer amount -> token units, using BigInt so large supplies do not lose precision first. */
export function toUnits(raw, decimals) {
  if (!raw || decimals == null || decimals < 0 || decimals > 18 || !/^\d+$/.test(raw)) return null;
  try {
    const big = BigInt(raw);
    const scale = 10n ** BigInt(decimals);
    const whole = big / scale;
    const frac = (big % scale).toString().padStart(decimals, "0").slice(0, 6);
    const n = Number(frac.length ? whole.toString() + "." + frac : whole.toString());
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/** Derived: Solana supply x CoinGecko price. */
export function valueAt(raw, decimals, price) {
  const units = toUnits(raw, decimals);
  return isNum(units) && isNum(price) ? units * price : null;
}

/** Gap of a against reference b, in basis points. */
export function gapBp(a, b) {
  return isNum(a) && isNum(b) && b !== 0 ? ((a - b) / b) * 1e4 : null;
}

/** Share of supply held by the given raw amounts (0..1). */
export function topShare(amounts, supplyRaw) {
  if (!amounts.length || !supplyRaw || !/^\d+$/.test(supplyRaw)) return null;
  try {
    const supply = BigInt(supplyRaw);
    if (supply === 0n) return null;
    let sum = 0n;
    for (const a of amounts) {
      if (!/^\d+$/.test(a)) return null;
      sum += BigInt(a);
    }
    return Number((1000000n * sum) / supply) / 1e6;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- the exit test
// How much of what is in issue on Solana could leave through Solana pools.
// Pool cover = GeckoTerminal total reserve for the token / (Solana supply x CoinGecko price).

export const THIN_COVER = 0.01; // under one dollar in pools per hundred in issue

/** Pool reserve as a share of the derived Solana value (0..n), or null when either side is missing. */
export function poolCover(reserveUsd, valueUsd) {
  return isNum(reserveUsd) && isNum(valueUsd) && valueUsd > 0 && reserveUsd >= 0 ? reserveUsd / valueUsd : null;
}

/** "US$3.78 per US$100" for a cover ratio. */
export function fmtPer100(cover) {
  if (!isNum(cover)) return NOT_RETURNED;
  const d = cover * 100;
  if (d > 0 && d < 0.01) return "Under US$0.01 per US$100";
  return "US$" + new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(d) + " per US$100";
}

/** 24 hour pool volume against pool reserve, as a multiple. */
export function poolTurnover(volumeUsd, reserveUsd) {
  return isNum(volumeUsd) && isNum(reserveUsd) && reserveUsd > 0 ? volumeUsd / reserveUsd : null;
}

/**
 * The Wall Street read: how much can leave before the price moves.
 * Assumes constant-product pools with reserves split evenly between the token
 * and the quote currency: the quote side holds half of the total pool liquidity.
 * Selling S dollars moves the spot price by a factor of p where
 * S = quoteSide x (1/sqrt(1-p) - 1). Real pools concentrate liquidity, route
 * across venues and charge fees, so treat this as the constant-product floor,
 * not a quote.
 */
export function exitCapacityUsd(reserveUsd, impact) {
  if (!isNum(reserveUsd) || reserveUsd <= 0 || !isNum(impact) || impact <= 0 || impact >= 1) return null;
  const quoteSide = reserveUsd / 2;
  return quoteSide * (1 / Math.sqrt(1 - impact) - 1);
}

/** Largest sale that keeps the constant-product price move under five cents in the dollar, or null. */
export function exitCapacity5(reserveUsd) {
  return exitCapacityUsd(reserveUsd, 0.05);
}

/** Same, under two cents. Two per cent is the impact band institutional desks quote most. */
export function exitCapacity2(reserveUsd) {
  return exitCapacityUsd(reserveUsd, 0.02);
}

/** Per-asset Wall Street rows: capacity at 2% and 5% impact, ranked shallowest first. */
export function wallStreetRows(desk) {
  return exitRows(desk).map((x) => {
    const cap2 = x.noPool ? 0 : exitCapacity2(x.reserve);
    const cap5 = x.noPool ? 0 : exitCapacity5(x.reserve);
    return { ...x, cap2, cap5 };
  }).filter((x) => !x.zero && x.value != null && (x.noPool || isNum(x.reserve)))
    .sort((a, b) => (a.cap5 ?? Infinity) - (b.cap5 ?? Infinity));
}

export function fmtTimes(a) {
  return isNum(a) ? new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(a) + "×" : NOT_RETURNED;
}

/**
 * A position against the Solana pools. It is a size comparison, not a quote:
 * the price a trade gets depends on each pool and on routing.
 */
export function sizeCheck(positionUsd, row) {
  if (!isNum(positionUsd) || positionUsd <= 0) return { band: "none", share: null, text: "Enter a position size in US dollars." };
  if (row?.poolStatus === "none") return { band: "no-pool", share: null, text: "No Solana pool. GeckoTerminal lists no pool for this token, so there is no on-chain pool to sell into." };
  const reserve = row?.poolReserveUsd;
  if (!isNum(reserve) || reserve <= 0) return { band: "unread", share: null, text: "Pool reserve was not returned on this read." };
  const share = positionUsd / reserve;
  let band;
  let text;
  if (share >= 1) { band = "larger"; text = "Larger than every Solana pool reserve for this token put together."; }
  else if (share >= 0.25) { band = "heavy"; text = "A quarter or more of all Solana pool reserves for this token."; }
  else if (share >= 0.05) { band = "visible"; text = "A visible share of the Solana pool reserves."; }
  else if (share >= 0.01) { band = "moderate"; text = "Between 1% and 5% of the Solana pool reserves."; }
  else { band = "small"; text = "Under 1% of the Solana pool reserves."; }
  return { band, share, text };
}

/** One exit-test row per asset, in desk order. Missing inputs stay null. */
export function exitRows(desk) {
  const assets = Array.isArray(desk?.assets) ? desk.assets : [];
  const bySlug = new Map(assets.map((r) => [r.slug, r]));
  return ASSETS.map((a) => {
    const r = bySlug.get(a.slug);
    const value = hasSupply(r?.supplyRaw) ? valueAt(r.supplyRaw, r.decimals, r.priceUsd) : null;
    const noPool = r?.poolStatus === "none";
    let reserve = isNum(r?.poolReserveUsd) ? r.poolReserveUsd : null;
    if (noPool) reserve = 0;
    const volume = !noPool && isNum(r?.poolVolume24hUsd) ? r.poolVolume24hUsd : null;
    const cover = value != null && reserve != null ? poolCover(reserve, value) : null;
    const cap = isNum(r?.globalMarketCap) && r.globalMarketCap > 0 ? r.globalMarketCap : null;
    return {
      asset: a, value, reserve, cover, noPool,
      zero: zeroSupply(r?.supplyRaw),
      volume,
      turnover: noPool ? null : poolTurnover(r?.poolVolume24hUsd, r?.poolReserveUsd),
      // Derived Solana value against CoinGecko's market cap. Above 1 the two are not the same measure.
      capRatio: value != null && cap != null ? value / cap : null,
      cap,
    };
  });
}

/** The headline of the exit test: per-category cover, the thinnest and deepest asset, and one plain reading. */
export function exitBrief(desk) {
  const rows = exitRows(desk).filter((x) => x.value != null && x.cover != null);
  const groups = [
    { id: "treasury", label: "Treasuries" },
    { id: "equity", label: "Tokenised equities" },
    { id: "stablecoin", label: "Stablecoins" },
  ].map((g) => {
    const mine = rows.filter((x) => x.asset.group === g.id);
    const value = mine.reduce((s, x) => s + x.value, 0);
    const reserve = mine.reduce((s, x) => s + x.reserve, 0);
    return { ...g, count: mine.length, value: mine.length ? value : null, reserve: mine.length ? reserve : null, cover: mine.length ? poolCover(reserve, value) : null };
  });
  const ranked = [...rows].sort((a, b) => a.cover - b.cover);
  const pooled = ranked.filter((x) => !x.noPool);
  const noPool = ranked.filter((x) => x.noPool);
  const thinnest = pooled[0] || null;
  const deepest = pooled.at(-1) ?? null;
  const noPoolValue = noPool.reduce((s, x) => s + x.value, 0);
  const equity = groups.find((g) => g.id === "equity");
  const when = fmtCiteWhen(desk?.fetchedAt);
  let reading;
  if (!rows.length) reading = "This read did not return a Solana supply, a CoinGecko price and a pool reserve for the same asset, so there is no exit test to report. Nothing has been filled in.";
  else {
    const parts = [];
    if (equity?.cover != null) parts.push("For every US$100 of tokenised equities in issue on Solana, " + fmtPer100(equity.cover).replace(" per US$100", "") + " sat in the Solana pools GeckoTerminal tracks");
    if (thinnest) parts.push("the thinnest pooled asset was " + thinnest.asset.symbol + " at " + fmtPer100(thinnest.cover));
    if (noPool.length) parts.push(noPool.map((x) => x.asset.symbol).join(" and ") + ", " + fmtUsd(noPoolValue, true) + " on Solana, had no Solana pool at all");
    const text = parts.join("; ");
    reading = text.charAt(0).toUpperCase() + text.slice(1) + ". Pool reserve is not the only way out: issuers redeem and other venues trade. This is not a recommendation.";
  }
  return { rows: ranked, groups, thinnest, deepest, noPool, noPoolValue, when, reading };
}

export function tone(a) {
  return !isNum(a) || Math.abs(a) < 0.05 ? "flat" : a > 0 ? "up" : "down";
}

export function programLabel(owner) {
  return owner === SPL_TOKEN ? "SPL Token" : owner === TOKEN_2022 ? "Token-2022" : owner || NOT_RETURNED;
}

/** A read counts as useful when at least one price or one supply came back. */
export function hasFigures(desk) {
  return !!desk && Array.isArray(desk.assets) && desk.assets.some((a) => a.priceUsd != null || a.supplyRaw != null);
}

// ---------------------------------------------------------------- read configs

export function browserConfig() {
  return { browser: true, rpcUrl: BROWSER_RPC_URL, rpcHost: "solana-rpc.publicnode.com", coinGeckoKey: "", coinGeckoPlan: null, notice: null };
}

/**
 * Server fallback config. SOLANA_RPC_URL is honoured only when it is https.
 * COINGECKO_PRO_API_KEY (a paid key, e.g. Analyst) wins over COINGECKO_API_KEY (a Demo key).
 */
export function serverConfig(env = {}) {
  let rpcUrl = SERVER_RPC_URL;
  let notice = null;
  if (env.SOLANA_RPC_URL) {
    try {
      const u = new URL(env.SOLANA_RPC_URL);
      if (u.protocol === "https:") rpcUrl = u.toString();
      else notice = "SOLANA_RPC_URL was not https, so the default RPC was used.";
    } catch {
      notice = "SOLANA_RPC_URL was not a valid URL, so the default RPC was used.";
    }
  }
  const proKey = (env.COINGECKO_PRO_API_KEY || "").trim();
  const demoKey = (env.COINGECKO_API_KEY || "").trim();
  const coinGeckoKey = proKey || demoKey;
  const coinGeckoPlan = proKey ? "pro" : demoKey ? "demo" : null;
  return { browser: false, rpcUrl, rpcHost: new URL(rpcUrl).host, coinGeckoKey, coinGeckoPlan, notice };
}

// ---------------------------------------------------------------- polite rate limiting

/** Serialises calls to one host and keeps a minimum spacing between them. */
function spacer() {
  let tail = Promise.resolve();
  let last = 0;
  return function (gapMs, fn) {
    const run = tail.then(async () => {
      const wait = last + gapMs - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
      return fn();
    });
    tail = run.then(() => undefined, () => undefined);
    return run;
  };
}
const coingeckoQueue = spacer();
const terminalQueue = spacer();
const rpcQueue = spacer();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- CoinGecko

const CG_PUBLIC = "https://api.coingecko.com";
const CG_PRO = "https://pro-api.coingecko.com";

/** Paid plans (Analyst and up) use pro-api.coingecko.com and x-cg-pro-api-key; Demo keys use the public host. */
export function coingeckoTarget(cfg) {
  const keyed = !cfg.browser && !!cfg.coinGeckoKey;
  const pro = keyed && cfg.coinGeckoPlan === "pro";
  return {
    origin: pro ? CG_PRO : CG_PUBLIC,
    header: keyed ? (pro ? "x-cg-pro-api-key" : "x-cg-demo-api-key") : null,
    gapMs: cfg.browser ? 1100 : pro ? 150 : keyed ? 400 : 1200,
  };
}

function cgHeaders(cfg, withKey = true) {
  const h = new Headers({ Accept: "application/json" });
  if (!cfg.browser) h.set("User-Agent", USER_AGENT);
  const { header } = coingeckoTarget(cfg);
  if (withKey && header) h.set(header, cfg.coinGeckoKey);
  return h;
}

async function coingecko(path, cfg) {
  const target = coingeckoTarget(cfg);
  const url = target.origin + "/api/v3" + path;
  if (new URL(url).origin !== target.origin) throw new Error("Refused a non-CoinGecko URL.");
  return coingeckoQueue(target.gapMs, async () => {
    const go = () => fetch(url, { headers: cgHeaders(cfg), cache: "no-store", signal: AbortSignal.timeout(20000) });
    const res = await go();
    if ((res.status === 401 || res.status === 403) && target.header) {
      // A rejected key should not blank the desk: retry keyless on the public host.
      const publicUrl = CG_PUBLIC + "/api/v3" + path;
      const again = await fetch(publicUrl, { headers: cgHeaders(cfg, false), cache: "no-store", signal: AbortSignal.timeout(20000) });
      if (!again.ok) throw new Error("CoinGecko returned " + again.status + " after the key was rejected.");
      return again.json();
    }
    if (res.status === 429) {
      await sleep(cfg.browser ? 1500 : 3000);
      const again = await go();
      if (!again.ok) throw new Error("CoinGecko returned " + again.status + ".");
      return again.json();
    }
    if (!res.ok) throw new Error("CoinGecko returned " + res.status + ".");
    return res.json();
  });
}

function num(a) {
  return isNum(a) ? a : null;
}

function numOrString(a) {
  if (isNum(a)) return a;
  if (typeof a === "string" && a.trim() !== "") {
    const n = Number(a);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** GET /coins/markets for all desk coin ids in one call. */
export async function readMarkets(coinIds, cfg) {
  const q = new URLSearchParams({ vs_currency: "usd", ids: coinIds.join(","), price_change_percentage: "24h,7d", precision: "full" });
  const list = await coingecko("/coins/markets?" + q.toString(), cfg);
  if (!Array.isArray(list)) throw new Error("CoinGecko markets did not return a list.");
  const out = new Map();
  for (const c of list) {
    if (!c.id) continue;
    out.set(c.id, {
      priceUsd: num(c.current_price),
      change24h: num(c.price_change_percentage_24h_in_currency),
      change7d: num(c.price_change_percentage_7d_in_currency),
      globalMarketCap: num(c.market_cap),
    });
  }
  return out;
}

/** GET /coins/categories, filtered to the desk's categories. */
export async function readCategories(cfg) {
  const list = await coingecko("/coins/categories", cfg);
  if (!Array.isArray(list)) throw new Error("CoinGecko categories did not return a list.");
  const wanted = new Set(CATEGORY_IDS);
  const out = [];
  for (const c of list) {
    const id = typeof c.id === "string" ? c.id : "";
    if (!wanted.has(id)) continue;
    out.push({ id, name: typeof c.name === "string" ? c.name : id, marketCap: num(c.market_cap), change24h: num(c.market_cap_change_24h) });
  }
  return out;
}

/** Chart windows the public CoinGecko call will accept. Anything else is seven days. */
export function normalizeChartDays(days) {
  const n = Number(days);
  return n === 30 || n === 90 ? n : 7;
}

/** GET /coins/{id}/market_chart?vs_currency=usd&days=7|30|90 -> [{t, price}] */
export async function readChart(coinId, cfg, days = 7) {
  const q = new URLSearchParams({ vs_currency: "usd", days: String(normalizeChartDays(days)) });
  const body = await coingecko("/coins/" + encodeURIComponent(coinId) + "/market_chart?" + q.toString(), cfg);
  if (!Array.isArray(body.prices)) return [];
  const points = [];
  for (const p of body.prices) {
    if (!Array.isArray(p) || p.length < 2) continue;
    const t = num(p[0]);
    const price = num(p[1]);
    if (t != null && price != null) points.push({ t, price });
  }
  return points;
}

// ---------------------------------------------------------------- GeckoTerminal (CoinGecko on-chain API)

/** GET /networks/solana/tokens/multi/{addresses} -> Map(mint -> {priceUsd, reserveUsd, volume24hUsd}) */
export async function readPools(mints, cfg) {
  const url = "https://api.geckoterminal.com/api/v2/networks/solana/tokens/multi/" + mints.join(",");
  const body = await terminalQueue(700, async () => {
    const go = () => {
      const h = new Headers({ Accept: cfg.browser ? "application/json" : "application/json;version=20230203" });
      if (!cfg.browser) h.set("User-Agent", USER_AGENT);
      return fetch(url, { headers: h, cache: "no-store", signal: AbortSignal.timeout(20000) });
    };
    const res = await go();
    if (res.status === 429) {
      await sleep(cfg.browser ? 1500 : 3000);
      const again = await go();
      if (!again.ok) throw new Error("GeckoTerminal returned " + again.status + ".");
      return again.json();
    }
    if (!res.ok) throw new Error("GeckoTerminal returned " + res.status + ".");
    return res.json();
  });
  const data = Array.isArray(body.data) ? body.data : [];
  const out = new Map();
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const at = item.attributes;
    if (!at) continue;
    const address = typeof at.address === "string" ? at.address : "";
    if (address) out.set(address, { priceUsd: numOrString(at.price_usd), reserveUsd: numOrString(at.total_reserve_in_usd), volume24hUsd: numOrString(at.volume_usd?.h24) });
  }
  return out;
}

/** GET /networks/solana/tokens/{mint}/pools -> the Solana pools GeckoTerminal lists for one token, largest reserve first. */
export async function readTokenPools(mint, cfg) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) throw new Error("Not a Solana mint.");
  const url = "https://api.geckoterminal.com/api/v2/networks/solana/tokens/" + mint + "/pools?page=1";
  const body = await terminalQueue(700, async () => {
    const h = new Headers({ Accept: cfg.browser ? "application/json" : "application/json;version=20230203" });
    if (!cfg.browser) h.set("User-Agent", USER_AGENT);
    const go = () => fetch(url, { headers: h, cache: "no-store", signal: AbortSignal.timeout(20000) });
    let res = await go();
    if (res.status === 429) {
      await sleep(cfg.browser ? 2500 : 3000);
      res = await go();
    }
    if (!res.ok) throw new Error("GeckoTerminal returned " + res.status + ".");
    return res.json();
  });
  const data = Array.isArray(body?.data) ? body.data : [];
  const out = [];
  for (const item of data) {
    const at = item?.attributes;
    if (!at || typeof at.address !== "string") continue;
    const dex = item.relationships?.dex?.data?.id;
    out.push({
      address: at.address,
      name: typeof at.name === "string" ? at.name : at.address,
      dex: typeof dex === "string" ? dex : null,
      reserveUsd: numOrString(at.reserve_in_usd),
      volume24hUsd: numOrString(at.volume_usd?.h24),
    });
  }
  return out.sort((a, b) => (b.reserveUsd ?? -1) - (a.reserveUsd ?? -1));
}

/** Which desk mints a wallet holds: owner-scoped token-account scan on both
 * token programs. Server-side only: api.mainnet-beta.solana.com allows this
 * read where publicnode blocks it. Returns { mint: uiAmount } for non-zero rows. */
export async function readWalletDeskHoldings(owner, cfg) {
  if (typeof owner !== "string" || owner.length < 32 || owner.length > 44) {
    throw new Error("Not a Solana address.");
  }
  const out = {};
  for (const programId of [SPL_TOKEN, TOKEN_2022]) {
    const rows = await rpc([{ method: "getTokenAccountsByOwner", params: [owner, { programId }, { encoding: "jsonParsed" }] }], cfg);
    const value = rows?.[0]?.result?.value;
    if (!Array.isArray(value)) continue;
    const mints = new Set(ASSETS.map((a) => a.mint));
    for (const entry of value) {
      const info = entry?.account?.data?.parsed?.info;
      if (!info || !mints.has(info.mint)) continue;
      const amount = info.tokenAmount?.uiAmount ?? 0;
      if (amount > 0) out[info.mint] = (out[info.mint] ?? 0) + amount;
    }
  }
  return out;
}

// ---------------------------------------------------------------- Solana JSON-RPC

async function rpc(calls, cfg, opts = {}) {
  const payload = calls.map((c, i) => ({ jsonrpc: "2.0", id: i + 1, method: c.method, params: c.params }));
  const send = async () => {
    const h = new Headers({ "Content-Type": "application/json" });
    if (!cfg.browser) h.set("User-Agent", USER_AGENT);
    const res = await fetch(cfg.rpcUrl, { method: "POST", headers: h, body: JSON.stringify(payload), cache: "no-store", signal: AbortSignal.timeout(25000) });
    const text = await res.text();
    if (res.status === 429) throw new Error("Solana RPC returned 429.");
    if (!res.ok) throw new Error("Solana RPC returned " + res.status + ".");
    const parsed = JSON.parse(text);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    if (list.length === 1 && list[0]?.error && calls.length === 1) throw new Error(list[0].error?.message || "Solana RPC returned an error.");
    return list;
  };
  return rpcQueue(350, async () => {
    try {
      return await send();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (!opts.retry || !msg.includes("429")) throw err;
      await sleep(2000);
      return send();
    }
  });
}

function parseMint(account) {
  if (!account || typeof account !== "object") return { supplyRaw: null, decimals: null, programOwner: null };
  const owner = typeof account.owner === "string" ? account.owner : null;
  const info = account.data?.parsed?.info;
  return {
    supplyRaw: typeof info?.supply === "string" && /^\d+$/.test(info.supply) ? info.supply : null,
    decimals: typeof info?.decimals === "number" ? info.decimals : null,
    programOwner: owner,
  };
}

/** getMultipleAccounts (jsonParsed) on each mint, four mints per call. */
export async function readMints(mints, cfg) {
  const accounts = new Map();
  let slot = null;
  let lastError = null;
  let anyOk = false;
  for (let i = 0; i < mints.length; i += 4) {
    const chunk = mints.slice(i, i + 4);
    try {
      const res = await rpc([{ method: "getMultipleAccounts", params: [chunk, { encoding: "jsonParsed" }] }], cfg, { retry: i === 0 });
      const result = res[0]?.result;
      if (typeof result?.context?.slot === "number") slot = result.context.slot;
      const values = Array.isArray(result?.value) ? result.value : [];
      chunk.forEach((mint, j) => accounts.set(mint, parseMint(values[j])));
      anyOk = true;
    } catch (err) {
      lastError = err;
    }
  }
  if (!anyOk && lastError) throw lastError;
  return { slot, accounts };
}

function parseLargest(item) {
  if (!item || item.error) return [];
  const values = Array.isArray(item.result?.value) ? item.result.value : [];
  const out = [];
  for (const v of values) {
    if (!v || typeof v !== "object") continue;
    const address = typeof v.address === "string" ? v.address : "";
    const amount = typeof v.amount === "string" ? v.amount : "";
    if (address && /^\d+$/.test(amount)) out.push({ address, amountRaw: amount });
  }
  return out;
}

/** getTokenLargestAccounts, one mint at a time; stops at the first refusal. */
export async function readLargest(mints, cfg) {
  const out = new Map();
  for (let i = 0; i < mints.length; i += 1) {
    const chunk = mints.slice(i, i + 1);
    let res;
    try {
      res = await rpc(chunk.map((m) => ({ method: "getTokenLargestAccounts", params: [m] })), cfg, { retry: false });
    } catch {
      break;
    }
    chunk.forEach((mint, j) => {
      const list = parseLargest(res[j]);
      if (list.length) out.set(mint, list);
    });
  }
  return out;
}

function leU64(b64) {
  try {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    if (bytes.length < 8) return null;
    let v = 0n;
    for (let i = 0; i < 8; i += 1) v += BigInt(bytes[i]) << (8n * BigInt(i));
    return v;
  } catch {
    return null;
  }
}

/**
 * Token-account census for small mints: getProgramAccounts with a mint filter and an 8-byte slice
 * of the balance (offset 64). Returns the count of non-zero token accounts and the 20 largest.
 */
export async function readCensus(mint, programOwner, cfg) {
  if (programOwner !== TOKEN_2022 && programOwner !== SPL_TOKEN) {
    return { count: null, largest: [], reason: "The token program was not identified, so the account scan was not sent." };
  }
  const filters = [{ memcmp: { offset: 0, bytes: mint } }];
  if (programOwner === SPL_TOKEN) filters.unshift({ dataSize: 165 });
  let res;
  try {
    res = await rpc([{ method: "getProgramAccounts", params: [programOwner, { encoding: "base64", filters, dataSlice: { offset: 64, length: 8 } }] }], cfg, { retry: false });
  } catch {
    return { count: null, largest: [], reason: "The RPC did not return a token-account list." };
  }
  const item = res[0];
  let list = null;
  if (item && !item.error) {
    const r = item.result;
    list = Array.isArray(r) ? r : r && typeof r === "object" && Array.isArray(r.value) ? r.value : null;
  }
  if (!list) return { count: null, largest: [], reason: "The RPC did not return a token-account list." };
  if (list.length > 40000) return { count: null, largest: [], reason: "The token-account list was too large to count on this read." };
  const rows = [];
  for (const a of list) {
    if (!a || typeof a !== "object") continue;
    const pubkey = typeof a.pubkey === "string" ? a.pubkey : "";
    const data = a.account?.data;
    const b64 = Array.isArray(data) ? data[0] : data;
    if (!pubkey || typeof b64 !== "string") continue;
    const amount = leU64(b64);
    if (amount != null && amount !== 0n) rows.push({ address: pubkey, amount });
  }
  rows.sort((a, b) => (a.amount > b.amount ? -1 : a.amount < b.amount ? 1 : 0));
  return { count: rows.length, largest: rows.slice(0, 20).map((r) => ({ address: r.address, amountRaw: r.amount.toString() })), reason: null };
}

// ---------------------------------------------------------------- the desk read

export function emptyAssetRead(slug) {
  return { slug, priceUsd: null, change24h: null, change7d: null, globalMarketCap: null, poolPriceUsd: null, poolReserveUsd: null, poolVolume24hUsd: null, poolStatus: "unread", supplyRaw: null, decimals: null, programOwner: null, slot: null, largest: null, holderCount: null };
}

/**
 * Reads the whole desk. onFirstPass (optional) receives the read as soon as prices, pools and
 * supplies are in, before the slower token-account scan (server read only).
 */
export async function readDesk(cfg, onFirstPass) {
  const failures = [];
  if (cfg.notice) failures.push(cfg.notice);
  const why = (fallback) => (err) => {
    failures.push(err instanceof Error ? err.message : fallback);
  };

  const marketsP = readMarkets(ASSETS.map((a) => a.coinId), cfg).catch((e) => (why("CoinGecko markets did not answer.")(e), new Map()));
  const categoriesP = readCategories(cfg).catch((e) => (why("CoinGecko categories did not answer.")(e), []));
  const poolsP = readPools(ASSETS.map((a) => a.mint), cfg)
    .then((pools) => ({ ok: true, pools }))
    .catch((e) => (why("GeckoTerminal did not answer.")(e), { ok: false, pools: new Map() }));
  const mintsP = readMints(ASSETS.map((a) => a.mint), cfg).catch((e) => (why("Solana RPC did not return mint accounts.")(e), { slot: null, accounts: new Map() }));

  const [markets, categories, pools, mints] = await Promise.all([marketsP, categoriesP, poolsP, mintsP]);

  const assets = ASSETS.map((a) => {
    const m = markets.get(a.coinId);
    const p = pools.pools.get(a.mint);
    const s = mints.accounts.get(a.mint);
    const poolPrice = p?.priceUsd ?? null;
    return {
      ...emptyAssetRead(a.slug),
      priceUsd: m?.priceUsd ?? null,
      change24h: m?.change24h ?? null,
      change7d: m?.change7d ?? null,
      globalMarketCap: m?.globalMarketCap ?? null,
      poolPriceUsd: poolPrice,
      poolReserveUsd: p?.reserveUsd ?? null,
      poolVolume24hUsd: p?.volume24hUsd ?? null,
      // "none" = GeckoTerminal answered but has no Solana pool price for this token (BUIDL).
      poolStatus: pools.ok ? (poolPrice == null ? "none" : "quoted") : "unread",
      supplyRaw: s?.supplyRaw ?? null,
      decimals: s?.decimals ?? null,
      programOwner: s?.programOwner ?? null,
    };
  });

  const desk = {
    fetchedAt: new Date().toISOString(),
    slot: mints.slot,
    rpcHost: cfg.rpcHost,
    usedCoinGeckoKey: !!cfg.coinGeckoKey && !cfg.browser,
    coinGeckoPlan: cfg.browser ? null : cfg.coinGeckoPlan || null,
    categories,
    assets,
    failures: [...new Set(failures)],
  };
  if (onFirstPass) onFirstPass(structuredClone(desk));

  // publicnode (the browser RPC) does not serve token-account scans without a personal token,
  // so the largest-account pass only runs against other RPCs (the server fallback).
  if (!cfg.rpcHost.includes("publicnode.com")) {
    let largest = new Map();
    try {
      largest = await readLargest(ASSETS.map((a) => a.mint), cfg);
    } catch {
      largest = new Map();
    }
    if (largest.size > 0) {
      for (const a of ASSETS) {
        const row = desk.assets.find((r) => r.slug === a.slug);
        const list = largest.get(a.mint);
        if (row && list?.length) row.largest = list;
      }
    }
    for (const a of ASSETS) {
      if (a.census !== "try") continue;
      const row = desk.assets.find((r) => r.slug === a.slug);
      if (!row) continue;
      const census = await readCensus(a.mint, row.programOwner, cfg);
      row.holderCount = census.count;
      if (census.largest.length) row.largest = census.largest;
    }
  }
  desk.failures = [...new Set(desk.failures)];
  return desk;
}

// ---------------------------------------------------------------- Wallet check (read-only)

const TOKEN_PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PQnso2JMztpx2B"];
const ATA_PROGRAM = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL";
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function b58decode(str) {
  let n = 0n;
  for (const ch of str) {
    const i = B58.indexOf(ch);
    if (i < 0) throw new Error("That is not a Solana address.");
    n = n * 58n + BigInt(i);
  }
  const out = [];
  while (n > 0n) {
    out.unshift(Number(n & 255n));
    n >>= 8n;
  }
  for (const ch of str) {
    if (ch !== "1") break;
    out.unshift(0);
  }
  return Uint8Array.from(out);
}

export function b58encode(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) + BigInt(b);
  let out = "";
  while (n > 0n) {
    out = B58[Number(n % 58n)] + out;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    out = "1" + out;
  }
  return out;
}

const P = 2n ** 255n - 19n;
const modp = (x) => ((x % P) + P) % P;
function powmod(base, exp) {
  let r = 1n;
  let b = modp(base);
  let e = exp;
  while (e > 0n) {
    if (e & 1n) r = (r * b) % P;
    b = (b * b) % P;
    e >>= 1n;
  }
  return r;
}
const D = modp(-121665n * powmod(121666n, P - 2n));

/** True when 32 bytes decode to a point on ed25519; program-derived addresses must not. */
export function onCurve(bytes) {
  let y = 0n;
  for (let i = 31; i >= 0; i -= 1) y = (y << 8n) + BigInt(i === 31 ? bytes[i] & 0x7f : bytes[i]);
  if (y >= P) return false;
  const y2 = (y * y) % P;
  const x2 = modp((y2 - 1n) * powmod(D * y2 + 1n, P - 2n));
  if (x2 === 0n) return (bytes[31] & 0x80) === 0;
  return powmod(x2, (P - 1n) / 2n) === 1n;
}

async function sha256(parts) {
  const len = parts.reduce((n, p) => n + p.length, 0);
  const buf = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { buf.set(p, o); o += p.length; }
  return new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
}

/** The associated token account of owner for mint under a token program. */
export async function associatedTokenAddress(owner, mint, tokenProgram) {
  const seeds = [b58decode(owner), b58decode(tokenProgram), b58decode(mint)];
  const program = b58decode(ATA_PROGRAM);
  const tag = new TextEncoder().encode("ProgramDerivedAddress");
  for (let bump = 255; bump >= 0; bump -= 1) {
    const h = await sha256([...seeds, Uint8Array.of(bump), program, tag]);
    if (!onCurve(h)) return b58encode(h);
  }
  throw new Error("No associated token address.");
}

/** Sums a wallet's balances of the desk's mints. Read-only: derives each associated token account, then one getMultipleAccounts. */
export async function readWalletHoldings(owner, cfg) {
  const address = String(owner || "").trim();
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address) || b58decode(address).length !== 32) throw new Error("That is not a Solana address.");
  const wanted = [];
  for (const a of ASSETS) for (const prog of TOKEN_PROGRAMS) wanted.push({ asset: a, ata: await associatedTokenAddress(address, a.mint, prog) });
  const calls = [];
  for (let i = 0; i < wanted.length; i += 10) calls.push({ method: "getMultipleAccounts", params: [wanted.slice(i, i + 10).map((w) => w.ata), { encoding: "jsonParsed", commitment: "confirmed" }] });
  const values = [];
  for (const call of calls) {
    const list = await rpc([call], cfg, { retry: true });
    const v = list[0]?.result?.value;
    if (!Array.isArray(v)) throw new Error("Solana RPC did not return the token accounts for this address.");
    values.push(...v);
  }
  const totals = new Map();
  values.forEach((acc, i) => {
    const info = acc?.data?.parsed?.info;
    const amount = Number(info?.tokenAmount?.uiAmountString);
    if (info?.mint !== wanted[i].asset.mint || !Number.isFinite(amount) || amount <= 0) return;
    totals.set(wanted[i].asset.slug, (totals.get(wanted[i].asset.slug) || 0) + amount);
  });
  return ASSETS.filter((a) => totals.has(a.slug)).map((a) => ({ asset: a, amount: totals.get(a.slug) }));
}

/** Prices a wallet's holdings and runs the size check on each against its Solana pools. */
export function walletExit(holdings, desk) {
  const assets = Array.isArray(desk?.assets) ? desk.assets : [];
  const bySlug = new Map(assets.map((r) => [r.slug, r]));
  return holdings.map((h) => {
    const r = bySlug.get(h.asset.slug);
    const usd = isNum(r?.priceUsd) ? h.amount * r.priceUsd : null;
    return { ...h, usd, check: usd == null ? { band: "unread", share: null, text: "Price was not returned on this read." } : sizeCheck(usd, r) };
  }).sort((a, b) => (b.usd ?? -1) - (a.usd ?? -1));
}

// ---------------------------------------------------------------- The wire (Trust the Signal headlines)

export const WIRE_FEED_URL = "https://www.trustthesignal.media/feed.xml";

function decodeXml(text) {
  return text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&apos;", "'").replaceAll("&amp;", "&").trim();
}

/** Headlines from the Trust the Signal RSS feed. Only links on trustthesignal.media are kept. */
export function parseWire(xml, limit = 6) {
  const items = [];
  for (const m of String(xml || "").matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const pick = (tag) => {
      const x = new RegExp("<" + tag + String.raw`[^>]*>([\s\S]*?)</` + tag + ">").exec(m[1]);
      return x ? decodeXml(x[1]) : "";
    };
    const title = pick("title");
    const link = pick("link");
    if (!title || !link.startsWith("https://www.trustthesignal.media/")) continue;
    const t = Date.parse(pick("pubDate"));
    items.push({ title, link, date: Number.isFinite(t) ? new Date(t).toISOString() : null });
    if (items.length >= limit) break;
  }
  return items;
}

export async function readWire() {
  const res = await fetch(WIRE_FEED_URL, { headers: { Accept: "application/rss+xml, application/xml", "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("Feed returned " + res.status + ".");
  return parseWire(await res.text());
}
