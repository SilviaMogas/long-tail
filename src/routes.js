// Solana Tokenisation Desk: shared routing.
// Used by the Cloudflare Worker (src/worker.js) and the Vercel Function (api/route.js).
// Page shells (desk, weekly note, method, asset pages) and the server fallbacks:
//   GET /api/desk          the same read the browser makes, taken from the server
//   GET /api/chart/{coin}?days=7|30|90  the CoinGecko series for one desk coin
//   GET /api/pools/{slug}  the Solana pools GeckoTerminal lists for one desk asset
// Static files in ./public (CSS, browser JS, icon) are served beside this handler:
// Workers Static Assets on Cloudflare, and the Vercel output directory on Vercel.
import { ASSETS, readDesk, readChart, readTokenPools, readWire, readWalletDeskHoldings, serverConfig, normalizeChartDays, issuerBySlug, issuerLabel, atomFeed } from "../public/static/core.js";

const SITE = "Solana Tokenisation Desk";
const DESCRIPTION = "Tokenised is not the same as tradeable. The exit test: how much of each tokenised treasury, equity and stablecoin in issue on Solana sits in Solana pools, from CoinGecko data and Solana on-chain supply.";
const LOADING_LEDE = "Reading CoinGecko and Solana in this browser. Figures appear when a source answers. Nothing is filled in ahead of that.";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function masthead(current) {
  const link = (href, key, label) => '<a href="' + href + '"' + (current === key ? ' aria-current="page"' : "") + ">" + label + "</a>";
  return '<header class="masthead"><a class="skip" href="#content">Skip to content</a><div class="masthead-row"><div class="brand-block"><a class="brand" href="https://www.trustthesignal.media/"><img class="brand-mark" src="/brand/logo-wordmark.png" alt="Trust the Signal" width="610" height="96"></a><p class="brand-sub">Solana desk · New York</p></div>' +
    '<nav aria-label="Sections">' + link("/", "desk", "Desk") + link("/note", "note", "Weekly note") + link("/method", "method", "Method") + "</nav></div>" +
    '<div class="rule" aria-hidden="true"></div></header>';
}

const STATIC_COLOPHON = '<footer class="colophon"><div><p>Market figures from the <a href="https://www.coingecko.com/" rel="noopener noreferrer">CoinGecko API</a>. Solana pool prices from <a href="https://www.geckoterminal.com/" rel="noopener noreferrer">GeckoTerminal</a>, CoinGecko&#x27;s public on-chain API. Supply and token accounts from Solana mainnet.</p></div><p>A derived figure is labelled as derived. This desk is a research view. It is not an offer, a solicitation or a trading venue.</p><p><a href="https://www.trustthesignal.media/">Trust the Signal</a>, published from New York. Built in December 2026 as new work for the Long Tail hackathon, Analytics, Data and Media.</p></footer>';

function page({ title, nav, body, dataPage = "", slug = "", script = true, origin = "", path = "/", description = DESCRIPTION, embed = false }) {
  const canonical = (origin || "") + path;
  const image = (origin || "") + "/og.svg";
  const mast = embed
    ? '<header class="masthead embed-bar"><a class="brand" href="https://www.trustthesignal.media/">Trust the Signal</a><p class="brand-sub">Solana desk · <a href="/">Open the full desk</a></p><div class="rule" aria-hidden="true"></div></header>'
    : masthead(nav);
  return '<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    "<title>" + esc(title) + '</title><meta name="description" content="' + esc(description) + '">' +
    '<link rel="alternate" type="application/atom+xml" title="Solana Tokenisation Desk" href="/feed.xml">' +
    '<meta property="og:type" content="article"><meta property="og:site_name" content="Trust the Signal">' +
    '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(description) + '">' +
    '<meta property="og:url" content="' + esc(canonical) + '"><meta property="og:image" content="' + esc(image) + '">' +
    '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="' + esc(title) + '">' +
    '<meta name="twitter:description" content="' + esc(description) + '"><meta name="twitter:image" content="' + esc(image) + '">' +
    '<link rel="icon" href="/icon.svg" sizes="any" type="image/svg+xml">' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Lora:ital,wght@0,400..700;1,400..700&family=Barlow+Condensed:wght@400;500;600;700&display=swap">' +
    '<link rel="stylesheet" href="/static/desk.css">' +
    (script ? '<script type="module" src="/static/app.js"><\/script>' : "") + "</head>" +
    '<body class="' + (embed ? "embed" : "") + '" data-page="' + dataPage + '"' + (slug ? ' data-slug="' + esc(slug) + '"' : "") + ">" + mast + '<div id="root">' + body + "</div></body></html>";
}

function loadingMain(kickerHtml, h1) {
  return '<main class="wrap" id="content" data-read="loading"><p class="kicker">' + kickerHtml + "</p><h1>" + esc(h1) + '</h1><p class="lede" data-read="loading">' + LOADING_LEDE + '</p><div class="skeleton" aria-hidden="true"><span></span><span></span><span></span></div></main>';
}

const METHOD_MAIN = "<main class=\"wrap method\" id=\"content\"><p class=\"kicker\">Method</p><h1>How a figure gets onto the page</h1><p class=\"lede\">The desk lists a fixed set of Solana mints. It does not invent a price, a supply or a holder total when a source is silent. The word on the page in that case is &quot;Not returned&quot;.</p><h2>CoinGecko</h2><p>Prices, 24 hour and 7 day changes, and global market caps come from <code>GET /coins/markets</code> on <code>api.coingecko.com/api/v3</code>, one call for the coin ids on this desk. Category context for the note comes from <code>GET /coins/categories</code>. The asset chart comes from <code>GET /coins/{id}/market_chart?vs_currency=usd&amp;days=7</code>, <code>30</code> or <code>90</code>.</p><p>The Solana pool price and pool reserve come from GeckoTerminal, which CoinGecko documents as the keyless on-chain API: <code>GET /networks/solana/tokens/multi/{addresses}</code> on <code>api.geckoterminal.com/api/v2</code>. The reserve is GeckoTerminal&#x27;s <code>total_reserve_in_usd</code> for that token. It is not a full order-book depth.</p><p>The page asks for these from the visitor&#x27;s browser. Public CoinGecko, GeckoTerminal and the public Solana RPC allow that cross-origin read. Cloudflare&#x27;s shared worker addresses are rate-limited or refused by those hosts, so a server-only fetch on the worker comes back empty. The browser read uses the visitor&#x27;s own address instead. A successful read is kept in the tab for about eight minutes, so moving between the desk, the note and an asset does not repeat the calls.</p><p>If the browser read returns no prices and no supplies, the page asks <code>/api/desk</code> on the worker. That route still calls the same hosts from the server. A paid key in <code>COINGECKO_PRO_API_KEY</code> (Analyst plan) is sent only on that server call, to <code>pro-api.coingecko.com</code> as the header <code>x-cg-pro-api-key</code>. Without it, a Demo key in <code>COINGECKO_API_KEY</code> is sent as <code>x-cg-demo-api-key</code>. Neither is sent to GeckoTerminal, written into the page, or used by the browser read. A rejected key is retried keyless on the public API. The Pro RWA routes are not used.</p><h2>Solana</h2><p>Supply is <code>getMultipleAccounts</code> on each mint, parsed as a token mint. The desk also asks for <code>getTokenLargestAccounts</code>. On the public RPC that method is often rate-limited. For the three treasury mints, which have a smaller account set, the desk instead calls <code>getProgramAccounts</code> with a mint filter and an 8-byte slice of the balance. That returns a count of non-zero token accounts and the largest balances. xStocks and stablecoins are not scanned that way: a full account list for those mints is too large for a page read. The count is token accounts, not unique owners.</p><p>The official RPC at <code>https://api.mainnet-beta.solana.com</code> returns 403 when the request has an Origin header, which a browser always sends, and it returns 403 to the shared Cloudflare worker address. The browser reads mint supply with <code>getMultipleAccounts</code> from <code>https://solana-rpc.publicnode.com</code>, which allows that call. That host does not serve a token-account scan without a personal token, so the desk leaves the largest-account column off the browser read instead of filling it with gaps. A mint whose supply is zero is labelled as having no tokens in issue and is left out of the derived total. On the reads taken for this desk, that is OUSG: the mint Ondo and CoinGecko publish has a supply of zero. When GeckoTerminal returns a token and no pool price, the cell says &quot;No Solana pool&quot;. BUIDL is in that position: the token is listed and its pool list is empty. <code>SOLANA_RPC_URL</code> overrides the server fallback only, and only when it is https. The browser does not receive it. A successful read stays in the tab for about eight minutes. Cloudflare KV is not used.</p><h2 id=\"twopercent\">The two per cent read</h2><p>The two per cent read asks the question a trading desk asks first: what size can leave before the price moves. For each asset the desk takes the aggregated Solana pool reserve from GeckoTerminal, assumes the pool is balanced so the quote side holds half of that liquidity, and applies the constant-product invariant the pools themselves run on. Selling a dollar amount S moves the spot price by a factor p where S = quoteSide x (1/sqrt(1-p) - 1). The table reports the largest S that keeps the move inside two cents and inside five cents in the dollar. Real pools concentrate liquidity, route across venues and charge fees, so the figure is the arithmetic floor of the exit, not a quote and not investment advice. An asset with no Solana pool is shown as having no on-chain exit at any size: the way out is the issuer, at the issuer&#x27;s pace.</p><h2>What is derived</h2><p>Solana supply multiplied by the CoinGecko price is computed on this page. It is the value of the tokens on Solana at the CoinGecko price. CoinGecko&#x27;s own market cap for these coins is global, and several of the tokens exist on more than one network, so the two numbers are shown apart and are not treated as the same fact.</p><p>The pool gap is the GeckoTerminal price minus the CoinGecko price, in basis points. The peg gap, for BUIDL, USDC, USDT and PYUSD, is the CoinGecko price against one US dollar. USDY and OUSG are not scored against a one-dollar peg.</p><h2 id=\"exit\">The exit test</h2><p>Pool cover answers one question: of the tokens in issue on Solana, how much sits where a holder could sell them on Solana. It is GeckoTerminal&#x27;s <code>total_reserve_in_usd</code> for the token, divided by the Solana supply at the CoinGecko price, and it is written as US dollars in pools per US$100 in issue. The supply is read from the mint on Solana mainnet. The price is the CoinGecko price. The reserve and the 24 hour pool volume (<code>volume_usd.h24</code>) come from the same GeckoTerminal call as the pool price. A token GeckoTerminal lists with no pool is shown as &quot;No Solana pool&quot;, which is a cover of zero and not a missing figure. A cover under US$1 per US$100 is marked Thin. That threshold is this desk&#x27;s own.</p><p>The size check divides a position, typed by the reader in US dollars, by that reserve. It is a comparison of sizes. It is not a quote: the price a trade gets depends on the pool it routes through. The typed figure stays in the reader&#x27;s browser. A pool&#x27;s reserve counts both sides of the pool, for example the NVDAx and the USDC in an NVDAx / USDC pool, so the amount a seller can take out of it is smaller than the reserve. That makes the size check generous, not strict. An asset page also lists the token&#x27;s Solana pools from <code>GET /networks/solana/tokens/{address}/pools</code>, each with its own reserve and 24 hour volume.</p><p>What the figure leaves out: issuer redemption, over-the-counter desks, centralised exchanges and other networks. A permissioned fund such as BUIDL is redeemed with its issuer and is not meant to trade in a pool. The exit test says what a Solana pool can absorb. It does not say an asset cannot be sold.</p><h2>Mints on this desk</h2><p>Each mint is the Solana address CoinGecko returned in <code>platforms.solana</code> for that coin on 12 December 2026. USDY and OUSG match the addresses Ondo publishes. BUIDL matches the address BlackRock publishes.</p><ul><li>BUIDL: <code>GyWgeqpy5GueU2YbkE8xqUeVEokCMMCEeUrfbtMw6phr</code></li><li>USDY: <code>A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6</code></li><li>OUSG: <code>i7u4r16TcsJTgq1kAG8opmVZyVnAKBwLKu6ZPMwzxNc</code></li><li>SPYx: <code>XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W</code></li><li>QQQx: <code>Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ</code></li><li>NVDAx: <code>Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh</code></li><li>TSLAx: <code>XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB</code></li><li>AAPLx: <code>XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp</code></li><li>MSFTx: <code>XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX</code></li><li>GOOGLx: <code>XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN</code></li><li>USDC: <code>EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v</code></li><li>USDT: <code>Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB</code></li><li>PYUSD: <code>2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo</code></li></ul><p>Issuer references: <a href=\"https://docs.ondo.finance/addresses\">Ondo contract addresses</a>, <a href=\"https://www.blackrock.com/corporate/compliance/scams-and-fraud/blackrock-token-addresses\">BlackRock token addresses</a>. Coin pages are linked from each asset.</p><h2>Public JSON and downloads</h2><p><code>GET /api/desk</code> returns this server read as JSON: <code>fetchedAt</code>, <code>slot</code>, <code>rpcHost</code>, <code>usedCoinGeckoKey</code>, <code>categories</code>, <code>assets</code> and <code>failures</code>. Each asset object carries the CoinGecko price, 24 hour and 7 day changes, global market cap, Solana pool price and reserve, pool status, raw supply, decimals and token program. Largest accounts and a holder count are present only when the RPC returned them. A missing figure is <code>null</code>. The browser calls this route only after its own read returns no prices and no supplies. A short cache on the server keeps a burst of identical calls from repeating the upstream read.</p><p><code>GET /api/chart/{coinId}?days=7</code> returns <code>[{&quot;t&quot;,&quot;price&quot;}]</code> for a coin on this desk. <code>days</code> may be 7, 30 or 90. Any other value is read as 7. An unknown coin is <code>404</code> with <code>{&quot;error&quot;:&quot;Not a coin on this desk.&quot;}</code>.</p><p>The desk page also downloads a CSV or a JSON file of the rows on screen. That file is built in the browser from the same read. It is not a second source.</p><h2>Issuers, citations, the feed and embeds</h2><p><code>GET /issuer/{slug}</code> is one issuer already named on an asset: BlackRock, Ondo, Backed, Circle, Tether or PayPal. The page sums that issuer's Solana value at the CoinGecko price and shows each mint. An unknown slug is a 404. Cite copies a line with the figure, the source names, a UTC time and a permalink. It is not a recommendation.</p><p><code>GET /feed.xml</code> is an Atom feed of the auto-generated weekly note and the notable lines from the same server read. It is cached with <code>/api/desk</code>. The desk does not send email. The weekly newsletter is <a href=\"https://www.trustthesignal.media/newsletter\">The Signal Dispatch</a>.</p><p><code>GET /embed/desk</code> and <code>GET /embed/asset/{slug}</code> are the same figures in a small page meant for an iframe. Those two responses send <code>Content-Security-Policy: frame-ancestors *</code>. An unknown asset embed is a 404.</p></main>";

const PRIVACY_MAIN = "<main class=\"wrap method\" id=\"content\"><p class=\"kicker\">Privacy</p><h1>Privacy policy — the Trust the Signal apps</h1><p class=\"lede\">Effective 16 December 2026. This policy covers the Trust the Signal Desk app and the Trust the Signal media app. The short version: neither app collects anything.</p><h2>What the apps do not do</h2><p>There are no accounts, no analytics SDKs, no advertising identifiers, no crash-reporting services and no tracking of any kind. Neither app accesses contacts, photos, location or files, and neither is directed at children under 13.</p><h2>The wallet connection (Desk app)</h2><p>When you connect a wallet, the connection happens on your device through Mobile Wallet Adapter. The app reads the wallet&#x27;s public token accounts — the same information any block explorer shows — through the desk&#x27;s backend, which does not log or store the address. The one signature the app asks for is an off-chain proof of ownership: it is never sent on-chain, never broadcast, and costs nothing. A tip (media app) is a transfer you sign yourself; the apps never custody funds.</p><h2>Network activity</h2><p>Market data comes from the CoinGecko API and GeckoTerminal through the desk&#x27;s own backend. Editorial content comes from the public feed at trustthesignal.media. No personal information is sent to those services. Standard anonymous network metadata generated by any internet request applies; it is not used to profile you.</p><h2>Changes</h2><p>We will update this page and the store listings if either app ever starts processing personal information.</p><h2>Contact</h2><p><a href=\"mailto:hey@trustthesignal.media\">hey@trustthesignal.media</a></p></main>";

const FRAME = { "content-security-policy": "frame-ancestors *" };

function html(body, status = 200, headers = {}) {
  return new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...headers } });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

const serverCache = new Map();

function cacheKey(parts) {
  let h = 2166136261;
  const s = parts.join("|");
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

function cached(key, ttl, produce) {
  const hit = serverCache.get(key);
  if (hit && Date.now() - hit.at < ttl) return Promise.resolve(hit.value);
  const inflight = serverCache.get(key + ":p");
  if (inflight) return inflight;
  const pending = Promise.resolve().then(produce).then((value) => {
    serverCache.set(key, { at: Date.now(), value });
    serverCache.delete(key + ":p");
    return value;
  }, (err) => {
    serverCache.delete(key + ":p");
    throw err;
  });
  serverCache.set(key + ":p", pending);
  return pending;
}

export async function handleRequest(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const shell = (opts) => page({ origin: url.origin, path, ...opts });
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });

    if (path === "/") {
      return html(shell({
        title: SITE, nav: "desk", dataPage: "desk",
        body: loadingMain("Solana · Tokenisation", "Can you get out?") + '<noscript><p class="wrap">Figures load in the browser from the public CoinGecko API and the public Solana RPC.</p></noscript>',
      }));
    }
    if (path === "/note") {
      return html(shell({ title: "Weekly note · " + SITE, nav: "note", dataPage: "note", body: loadingMain("Weekly note", "What the desk can say") }));
    }
    if (path === "/privacy") {
      return html(shell({ title: "Privacy · " + SITE, nav: "method", path: "/privacy", body: PRIVACY_MAIN + STATIC_COLOPHON, script: false }));
    }
    if (path === "/method") {
      return html(shell({ title: "Method · " + SITE, nav: "method", path: "/method", body: METHOD_MAIN + STATIC_COLOPHON, script: false }));
    }
    const issuerMatch = path.match(/^\/issuer\/([a-z0-9-]+)$/);
    if (issuerMatch) {
      const issuer = issuerBySlug(issuerMatch[1]);
      if (issuer) {
        const label = issuerLabel(issuer);
        return html(shell({
          title: label + " · " + SITE, nav: "", dataPage: "issuer", slug: issuer.slug,
          description: label + " on the Solana Tokenisation Desk. " + issuer.about,
          body: loadingMain("Issuer", label),
        }));
      }
    }
    if (path === "/embed/desk") {
      return html(shell({
        title: SITE, nav: "", dataPage: "embed-desk", embed: true, path: "/embed/desk",
        description: DESCRIPTION,
        body: loadingMain("Solana · Tokenisation", "Solana Tokenisation Desk"),
      }), 200, FRAME);
    }
    const embedAsset = path.match(/^\/embed\/asset\/([a-z0-9-]+)$/);
    if (embedAsset) {
      const asset = ASSETS.find((a) => a.slug === embedAsset[1]);
      if (asset) {
        return html(shell({
          title: asset.symbol + " · " + SITE, nav: "", dataPage: "embed-asset", slug: asset.slug, embed: true,
          description: asset.symbol + " on Solana. " + asset.about,
          body: loadingMain("Embed", asset.symbol),
        }), 200, FRAME);
      }
    }
    if (path === "/feed.xml") {
      const cfg = serverConfig(env);
      const key = "desk:" + cacheKey([env?.SOLANA_RPC_URL || "", cfg.coinGeckoPlan || "", cfg.coinGeckoKey || ""]);
      const desk = await cached(key, 90000, () => readDesk(cfg));
      const xml = atomFeed(desk, url.origin);
      return new Response(xml, { status: 200, headers: { "content-type": "application/atom+xml; charset=utf-8", "cache-control": "public, max-age=300" } });
    }
    const assetMatch = path.match(/^\/asset\/([a-z0-9-]+)$/);
    if (assetMatch) {
      const asset = ASSETS.find((a) => a.slug === assetMatch[1]);
      if (asset) {
        return html(shell({
          title: asset.symbol + " · " + SITE, nav: "", dataPage: "asset", slug: asset.slug,
          description: asset.symbol + " on Solana. " + asset.about,
          body: loadingMain('<a href="/">Desk</a> · ' + esc(asset.issuer), asset.symbol),
        }));
      }
    }
    if (path === "/api/desk") {
      // Server fallback: same hosts, called from this process (Worker or Vercel).
      // An optional CoinGecko key is sent only here: COINGECKO_PRO_API_KEY (pro-api, x-cg-pro-api-key)
      // or else COINGECKO_API_KEY (Demo, x-cg-demo-api-key).
      const cfg = serverConfig(env);
      const key = "desk:" + cacheKey([env?.SOLANA_RPC_URL || "", cfg.coinGeckoPlan || "", cfg.coinGeckoKey || ""]);
      const desk = await cached(key, 90000, () => readDesk(cfg));
      return json(desk);
    }
    const walletMatch = /^\/api\/wallet\/([1-9A-HJ-NP-Za-km-z]{32,44})$/.exec(path);
    if (walletMatch) {
      // Owner-scoped read for the Seeker app: which desk mints the wallet holds.
      // Server-side because the public browser RPC blocks token-account scans.
      try {
        const cfg = serverConfig(env);
        const holdings = await cached("wallet:" + walletMatch[1], 60000, () => readWalletDeskHoldings(walletMatch[1], cfg));
        return json({ owner: walletMatch[1], holdings });
      } catch (err) {
        return json({ error: err instanceof Error ? err.message : "The wallet read failed." }, 502);
      }
    }
    if (path === "/api/wire") {
      try {
        return json(await cached("wire", 600000, async () => {
          const list = await readWire();
          if (!list.length) throw new Error("empty wire");
          return list;
        }));
      } catch {
        return json([]);
      }
    }
    const poolsMatch = /^\/api\/pools\/([a-z0-9-]+)$/.exec(path);
    if (poolsMatch) {
      const poolAsset = ASSETS.find((a) => a.slug === poolsMatch[1]);
      if (!poolAsset) return json({ error: "Not an asset on this desk." }, 404);
      try {
        return json(await cached("pools:" + poolAsset.slug, 120000, async () => {
          const list = await readTokenPools(poolAsset.mint, serverConfig(env));
          if (!list.length) throw new Error("empty pools");
          return list;
        }));
      } catch {
        return json([]);
      }
    }
    const chartMatch = path.match(/^\/api\/chart\/([a-z0-9-]+)$/);
    if (chartMatch) {
      const coinId = chartMatch[1];
      if (!ASSETS.some((a) => a.coinId === coinId)) return json({ error: "Not a coin on this desk." }, 404);
      const days = normalizeChartDays(url.searchParams.get("days"));
      const cfg = serverConfig(env);
      const key = "chart:" + coinId + ":" + days + ":" + cacheKey([cfg.coinGeckoKey || ""]);
      let points = [];
      try {
        points = await cached(key, 300000, async () => {
          const series = await readChart(coinId, cfg, days);
          if (!series.length) throw new Error("empty chart");
          return series;
        });
      } catch {
        points = [];
      }
      return json(points);
    }
    return html(shell({
      title: (path.startsWith("/asset/") ? "Asset · " : "Not found · ") + SITE, nav: "", script: false,
      body: '<main class="wrap" id="content"><p class="kicker">404</p><h1>This page could not be found.</h1><p class="lede"><a href="/">Back to the desk</a></p></main>',
    }), 404);
}
