// Solana Tokenisation Desk: shared routing.
// Used by the Cloudflare Worker (src/worker.js) and the Vercel Function (api/route.js).
// Page shells (desk, weekly note, method, asset pages) and the server fallbacks:
//   GET /api/desk          the same read the browser makes, taken from the server
//   GET /api/chart/{coin}  the seven-day CoinGecko series for one desk coin
// Static files in ./public (CSS, browser JS, icon) are served beside this handler:
// Workers Static Assets on Cloudflare, and the Vercel output directory on Vercel.
import { ASSETS, readDesk, readChart, serverConfig } from "../public/static/core.js";

const SITE = "Solana Tokenisation Desk";
const DESCRIPTION = "A Trust the Signal research desk for tokenised treasuries, tokenised equities and stablecoins on Solana, using CoinGecko prices and Solana on-chain supply.";
const LOADING_LEDE = "Reading CoinGecko and Solana in this browser. Figures appear when a source answers. Nothing is filled in ahead of that.";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function masthead(current) {
  const link = (href, key, label) => '<a href="' + href + '"' + (current === key ? ' aria-current="page"' : "") + ">" + label + "</a>";
  return '<header class="masthead"><a class="skip" href="#content">Skip to content</a><div class="masthead-row"><p class="brand">Trust the Signal</p>' +
    '<nav aria-label="Sections">' + link("/", "desk", "Desk") + link("/note", "note", "Weekly note") + link("/method", "method", "Method") + "</nav></div>" +
    '<div class="rule" aria-hidden="true"></div></header>';
}

const STATIC_COLOPHON = '<footer class="colophon"><div><p>Market figures from the <a href="https://www.coingecko.com/" rel="noopener noreferrer">CoinGecko API</a>. Solana pool prices from <a href="https://www.geckoterminal.com/" rel="noopener noreferrer">GeckoTerminal</a>, CoinGecko&#x27;s public on-chain API. Supply and token accounts from Solana mainnet.</p></div><p>A derived figure is labelled as derived. This desk is a research view. It is not an offer, a solicitation or a trading venue.</p><p>Built in December 2026 as new work for the Long Tail hackathon, Analytics, Data and Media.</p></footer>';

function page({ title, nav, body, dataPage = "", slug = "", script = true }) {
  return '<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    "<title>" + esc(title) + '</title><meta name="description" content="' + esc(DESCRIPTION) + '">' +
    '<link rel="icon" href="/icon.svg" sizes="any" type="image/svg+xml"><link rel="stylesheet" href="/static/desk.css">' +
    (script ? '<script type="module" src="/static/app.js"><\/script>' : "") + "</head>" +
    '<body data-page="' + dataPage + '"' + (slug ? ' data-slug="' + esc(slug) + '"' : "") + ">" + masthead(nav) + '<div id="root">' + body + "</div></body></html>";
}

function loadingMain(kickerHtml, h1) {
  return '<main class="wrap" id="content" data-read="loading"><p class="kicker">' + kickerHtml + "</p><h1>" + esc(h1) + '</h1><p class="lede" data-read="loading">' + LOADING_LEDE + "</p></main>";
}

const METHOD_MAIN = "<main class=\"wrap method\" id=\"content\"><p class=\"kicker\">Method</p><h1>How a figure gets onto the page</h1><p class=\"lede\">The desk lists a fixed set of Solana mints. It does not invent a price, a supply or a holder total when a source is silent. The word on the page in that case is &quot;Not returned&quot;.</p><h2>CoinGecko</h2><p>Prices, 24 hour and 7 day changes, and global market caps come from <code>GET /coins/markets</code> on <code>api.coingecko.com/api/v3</code>, one call for the coin ids on this desk. Category context for the note comes from <code>GET /coins/categories</code>. The asset chart comes from <code>GET /coins/{id}/market_chart?vs_currency=usd&amp;days=7</code>.</p><p>The Solana pool price and pool reserve come from GeckoTerminal, which CoinGecko documents as the keyless on-chain API: <code>GET /networks/solana/tokens/multi/{addresses}</code> on <code>api.geckoterminal.com/api/v2</code>. The reserve is GeckoTerminal&#x27;s <code>total_reserve_in_usd</code> for that token. It is not a full order-book depth.</p><p>The page asks for these from the visitor&#x27;s browser. Public CoinGecko, GeckoTerminal and the public Solana RPC allow that cross-origin read. Cloudflare&#x27;s shared worker addresses are rate-limited or refused by those hosts, so a server-only fetch on the worker comes back empty. The browser read uses the visitor&#x27;s own address instead. A successful read is kept in the tab for about eight minutes, so moving between the desk, the note and an asset does not repeat the calls.</p><p>If the browser read returns no prices and no supplies, the page asks <code>/api/desk</code> on the worker. That route still calls the same hosts from the server. A Demo key in <code>COINGECKO_API_KEY</code> is sent only on that server call, as the header <code>x-cg-demo-api-key</code>. It is not sent to GeckoTerminal, not written into the page, and not used by the browser read. The Pro RWA routes are not used.</p><h2>Solana</h2><p>Supply is <code>getMultipleAccounts</code> on each mint, parsed as a token mint. The desk also asks for <code>getTokenLargestAccounts</code>. On the public RPC that method is often rate-limited. For the three treasury mints, which have a smaller account set, the desk instead calls <code>getProgramAccounts</code> with a mint filter and an 8-byte slice of the balance. That returns a count of non-zero token accounts and the largest balances. xStocks and stablecoins are not scanned that way: a full account list for those mints is too large for a page read. The count is token accounts, not unique owners.</p><p>The official RPC at <code>https://api.mainnet-beta.solana.com</code> returns 403 when the request has an Origin header, which a browser always sends, and it returns 403 to the shared Cloudflare worker address. The browser reads mint supply with <code>getMultipleAccounts</code> from <code>https://solana-rpc.publicnode.com</code>, which allows that call. That host does not serve a token-account scan without a personal token, so the desk leaves the largest-account column off the browser read instead of filling it with gaps. A mint whose supply is zero is labelled as having no tokens in issue and is left out of the derived total. On the reads taken for this desk, that is OUSG: the mint Ondo and CoinGecko publish has a supply of zero. When GeckoTerminal returns a token and no pool price, the cell says &quot;No Solana pool&quot;. BUIDL is in that position: the token is listed and its pool list is empty. <code>SOLANA_RPC_URL</code> overrides the server fallback only, and only when it is https. The browser does not receive it. A successful read stays in the tab for about eight minutes. Cloudflare KV is not used.</p><h2>What is derived</h2><p>Solana supply multiplied by the CoinGecko price is computed on this page. It is the value of the tokens on Solana at the CoinGecko price. CoinGecko&#x27;s own market cap for these coins is global, and several of the tokens exist on more than one network, so the two numbers are shown apart and are not treated as the same fact.</p><p>The pool gap is the GeckoTerminal price minus the CoinGecko price, in basis points. The peg gap, for BUIDL, USDC, USDT and PYUSD, is the CoinGecko price against one US dollar. USDY and OUSG are not scored against a one-dollar peg.</p><h2>Mints on this desk</h2><p>Each mint is the Solana address CoinGecko returned in <code>platforms.solana</code> for that coin on 12 December 2026. USDY and OUSG match the addresses Ondo publishes. BUIDL matches the address BlackRock publishes.</p><ul><li>BUIDL: <code>GyWgeqpy5GueU2YbkE8xqUeVEokCMMCEeUrfbtMw6phr</code></li><li>USDY: <code>A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6</code></li><li>OUSG: <code>i7u4r16TcsJTgq1kAG8opmVZyVnAKBwLKu6ZPMwzxNc</code></li><li>SPYx: <code>XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W</code></li><li>QQQx: <code>Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ</code></li><li>NVDAx: <code>Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh</code></li><li>TSLAx: <code>XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB</code></li><li>AAPLx: <code>XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp</code></li><li>MSFTx: <code>XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX</code></li><li>GOOGLx: <code>XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN</code></li><li>USDC: <code>EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v</code></li><li>USDT: <code>Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB</code></li><li>PYUSD: <code>2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo</code></li></ul><p>Issuer references: <a href=\"https://docs.ondo.finance/addresses\">Ondo contract addresses</a>, <a href=\"https://www.blackrock.com/corporate/compliance/scams-and-fraud/blackrock-token-addresses\">BlackRock token addresses</a>. Coin pages are linked from each asset.</p></main>";

function html(body, status = 200) {
  return new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

export async function handleRequest(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });

    if (path === "/") {
      return html(page({
        title: SITE, nav: "desk", dataPage: "desk",
        body: loadingMain("Solana · Tokenisation", "Solana Tokenisation Desk") + '<noscript><p class="wrap">Figures load in the browser from the public CoinGecko API and the public Solana RPC.</p></noscript>',
      }));
    }
    if (path === "/note") {
      return html(page({ title: "Weekly note · " + SITE, nav: "note", dataPage: "note", body: loadingMain("Weekly note", "What the desk can say") }));
    }
    if (path === "/method") {
      return html(page({ title: "Method · " + SITE, nav: "method", body: METHOD_MAIN + STATIC_COLOPHON, script: false }));
    }
    const assetMatch = path.match(/^\/asset\/([a-z0-9-]+)$/);
    if (assetMatch) {
      const asset = ASSETS.find((a) => a.slug === assetMatch[1]);
      if (asset) {
        return html(page({
          title: asset.symbol + " · " + SITE, nav: "", dataPage: "asset", slug: asset.slug,
          body: loadingMain('<a href="/">Desk</a> · ' + esc(asset.issuer), asset.symbol),
        }));
      }
    }
    if (path === "/api/desk") {
      // Server fallback: same hosts, called from this process (Worker or Vercel).
      // An optional CoinGecko Demo key (COINGECKO_API_KEY) is sent only here, as x-cg-demo-api-key.
      const desk = await readDesk(serverConfig(env));
      return json(desk);
    }
    const chartMatch = path.match(/^\/api\/chart\/([a-z0-9-]+)$/);
    if (chartMatch) {
      const coinId = chartMatch[1];
      if (!ASSETS.some((a) => a.coinId === coinId)) return json({ error: "Not a coin on this desk." }, 404);
      let points = [];
      try {
        points = await readChart(coinId, serverConfig(env));
      } catch {
        points = [];
      }
      return json(points);
    }
    return html(page({
      title: (path.startsWith("/asset/") ? "Asset · " : "Not found · ") + SITE, nav: "", script: false,
      body: '<main class="wrap" id="content"><p class="kicker">404</p><h1>This page could not be found.</h1><p class="lede"><a href="/">Back to the desk</a></p></main>',
    }), 404);
}
