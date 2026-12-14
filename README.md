# Solana Tokenisation Desk

A Trust the Signal research desk for **tokenised treasuries, tokenised equities and stablecoins on Solana**.
It reads **CoinGecko** for price, 24h / 7d change and global market cap, **GeckoTerminal** (CoinGecko's on-chain API) for the Solana pool price,
and **Solana mainnet** for each mint's on-chain supply. It then shows what those numbers say together: the value of the Solana supply at the CoinGecko price,
the gap between the Solana pool price and the CoinGecko price, and the gap against a one-dollar reference for dollar tokens.

- **Live:** https://tts-solana-tokenisation-desk.silviamogas.workers.dev
- **Hackathon:** Solana x CoinGecko *Long Tail* hackathon, track **Analytics, Data & Media**
- **Author:** Silvia Mogas / Trust The Signal
- **License:** MIT

Nothing is hardcoded. Every figure comes from a live public source at read time. When a source is silent, the page says **"Not returned"**. It never fills in a number.

## Pages

| Route | What it shows |
| --- | --- |
| `/` | The desk: three sections (Treasuries, Tokenised equities, Stablecoins), 13 assets, with Solana supply, the CoinGecko price and global cap, 24h change and the pool or peg gap. Headline facts: Solana supply at the CoinGecko price (derived), the CoinGecko *Tokenized Treasuries* category cap, and the widest Solana pool gap. |
| `/asset/{slug}` | One asset: mint, token program (SPL Token / Token-2022), all figures, a CoinGecko price chart (7, 30 or 90 days), the latest Solana pool spread where a pool exists, a copy-link control, and links to CoinGecko, Solscan and GeckoTerminal. |
| `/note` | The weekly note, written in the browser from the current read. It covers the CoinGecko category caps, the derived Solana total, the largest 24h move, the widest pool gap, the furthest from peg, and treasury supply. Every sentence comes from figures that came back. |
| `/method` | The methodology: endpoints, what is derived, caveats, and the list of mints. |
| `/issuer/{slug}` | One issuer's mints, derived Solana value and share of the desk. Unknown slugs are a 404. |
| `/embed/desk`, `/embed/asset/{slug}` | Small iframe pages. Unknown assets are a 404. |
| `/feed.xml` | Atom feed of the auto-generated note and notable lines. |
| `/api/desk` | Server fallback. The server makes the same read and returns JSON. |
| `/api/chart/{coinId}?days=7` | Server fallback for the chart (desk coins only). `days` may be 7, 30 or 90. |

## Assets (13)

| Symbol | CoinGecko id | Solana mint |
| --- | --- | --- |
| BUIDL | blackrock-usd-institutional-digital-liquidity-fund | GyWgeqpy5GueU2YbkE8xqUeVEokCMMCEeUrfbtMw6phr |
| USDY | ondo-us-dollar-yield | A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6 |
| OUSG | ousg | i7u4r16TcsJTgq1kAG8opmVZyVnAKBwLKu6ZPMwzxNc |
| SPYx | sp500-xstock | XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W |
| QQQx | nasdaq-xstock | Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ |
| NVDAx | nvidia-xstock | Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh |
| TSLAx | tesla-xstock | XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB |
| AAPLx | apple-xstock | XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp |
| MSFTx | microsoft-xstock | XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX |
| GOOGLx | alphabet-xstock | XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN |
| USDC | usd-coin | EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v |
| USDT | tether | Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB |
| PYUSD | paypal-usd | 2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo |

Each mint is the Solana address CoinGecko returned in `platforms.solana` for that coin on 12 December 2026. USDY and OUSG match the addresses Ondo publishes, and BUIDL matches the address BlackRock publishes.

## How CoinGecko is used

- `GET /coins/markets?vs_currency=usd&ids=…&price_change_percentage=24h,7d&precision=full`: one call for all 13 coins, returning the USD price, 24h and 7d change and global market cap.
- `GET /coins/categories`: category context (`tokenized-treasuries`, `tokenized-stock`, `xstocks-ecosystem`, `stablecoins`).
- `GET /coins/{id}/market_chart?vs_currency=usd&days=7`: the seven-day chart on each asset page.
- **GeckoTerminal** `GET /api/v2/networks/solana/tokens/multi/{mints}`: the Solana pool price (`price_usd`) and reserve (`total_reserve_in_usd`).
  GeckoTerminal can answer with a token but no pool price. The desk then shows **"No Solana pool"**, which is not a price of zero.

## How Solana is used

- `getMultipleAccounts` (jsonParsed) on the mints, four per call. This gives the supply, the decimals and the owning token program (SPL Token or Token-2022).
- The server read (on an RPC that allows it) also calls `getTokenLargestAccounts`. For the three treasury mints it runs a `getProgramAccounts` census with a mint `memcmp` filter and an 8-byte `dataSlice` of the balance.
  That gives the count of non-zero token accounts and the largest balances.
- Supply maths uses BigInt on the raw integer supply, so precision is not lost before it is scaled by the decimals.

## Extra mile

The desk page, in the browser:

- **Category overview.** Derived Solana value for treasuries, xStocks and stablecoins, each as a share of this desk's total. Where it is meaningful, that value is also set next to CoinGecko's global category cap and labelled as a different measure.
- **Signals.** Short lines written from the live read: the largest 24 hour move, the widest pool-versus-CoinGecko spread, the furthest dollar reference, and supply changes against the previous read kept in this browser. The panel is marked auto-generated. If this browser has no earlier supply, the line says so. It does not invent a delta.
- **Table.** Search, category chips (treasuries, xStocks, stablecoins) and sortable columns. A spread of 25 basis points or more is badged Premium or Discount. A 24 hour move of 3% or more is badged and highlighted. Badges use words, not colour alone.
- **Chart.** On an asset page, 7d / 30d / 90d from CoinGecko `market_chart`. The latest pool spread is a sentence under the line. The line is not a pool history. Each window is cached in the tab for about 15 minutes.
- **Export.** CSV and JSON of the rows on screen. `GET /api/desk` remains the documented public JSON read. The method page lists the fields.
- **Share.** Each asset is `/asset/{slug}`, with Open Graph title, description and `/og.svg`. Copy link uses the clipboard, and shows the URL if the clipboard is refused.
- **30-second summary.** Four figures at the top of the desk: derived Solana value, the largest category share, the biggest 24 hour move, and the UTC time of the read, plus one auto-generated line. It is labelled as not a recommendation.
- **Cite this.** Copies a line with the figure, the source names (CoinGecko, Solana mainnet, GeckoTerminal), a UTC timestamp and a permalink. If the clipboard is refused, the line is shown on the page.
- **Issuer pages.** `/issuer/{slug}` for BlackRock / Securitize, Ondo, Backed / xStocks, Circle, Tether and PayPal / Paxos. Each page sums that issuer's Solana value, shows its share of the desk, and links every mint. An unknown slug is a 404.
- **Weekly signal.** The desk does not send email. It links to [The Signal Dispatch](https://www.trustthesignal.media/newsletter). `/feed.xml` is an Atom feed of the auto-generated note and the notable lines. A Watch control on an asset is stored in this browser and, on a later visit, marks a change in price or supply.
- **Embeds.** `/embed/desk` and `/embed/asset/{slug}` are small pages for an iframe. Those responses allow framing (`frame-ancestors *`). Embed copies the iframe markup.

The server keeps a successful `/api/desk` read for about 90 seconds and a non-empty chart for about five minutes, keyed so a different RPC or CoinGecko key is not served from the wrong entry. The browser still does the primary read.

## Derived figures

- **Solana supply at the CoinGecko price** = on-chain supply × CoinGecko price. It is labelled as derived. It is not CoinGecko's market cap, which is global and covers several chains.
- **Pool gap** = (GeckoTerminal Solana price − CoinGecko price) / CoinGecko price, in basis points.
- **Peg gap** (BUIDL, USDC, USDT, PYUSD) = CoinGecko price against US$1, in basis points. USDY and OUSG are not pegged, so they are not scored on this.

## Architecture

```
public/
  static/core.js   shared read logic: asset list, CoinGecko / GeckoTerminal / Solana RPC clients, maths, formatting
  static/app.js    browser renderer for the desk, note and asset pages, with a tab cache (sessionStorage, ~8 min)
  static/desk.css  styles
  icon.svg
  og.svg           static Open Graph image for asset and desk links
src/routes.js      shared routing: page shells, the /method page, /api/desk and /api/chart
src/worker.js      Cloudflare Worker entry (calls src/routes.js)
api/index.js       Vercel Function entry (calls src/routes.js)
vercel.json        rewrites dynamic routes to the function; static files come from public/
test/              unit, route, live-read and worker smoke tests
wrangler.toml
```

The visual system follows [Trust the Signal](https://www.trustthesignal.media/): paper `#f4f1ea`, ink `#111`, signal red `#d62828`, oxblood `#5a1a1a`, Playfair Display for the wordmark and headlines, Lora for body text, Barlow Condensed for labels. The wordmark in the header links back to the publication. The same palette is described on [Silvia Mogas's brand guide](https://www.silviamogas.com/brand) (paper `#FAF7F2`, ink `#0A0A0A`, red `#C8102E`, Playfair Display). The blackletter masthead on the publication site is not used here, so the desk stays readable.

The read runs in the **visitor's browser**. Public CoinGecko, GeckoTerminal and `solana-rpc.publicnode.com` allow cross-origin reads. Cloudflare's shared Worker IPs are often rate-limited or refused by those hosts, so a browser read is more reliable.
If the browser read returns no prices and no supplies, the page calls `/api/desk`, and the server (the Worker, or the Vercel Function) makes the same read.
Requests to each host are spaced out (CoinGecko ~1.1 s, GeckoTerminal 0.7 s, RPC 0.35 s), and a 429 gets one retry.

## Run locally

```bash
npm install
npx wrangler dev          # http://localhost:8787
```

Tests:

```bash
npm test                  # offline: the asset list, maths, and every server route
npm run test:live         # live: runs the browser read from Node and checks all 13 assets return a price and a supply
npm run test:worker       # with wrangler dev running: checks the routes and the /api/desk fallback
```

## Deploy

```bash
npx wrangler login
npx wrangler deploy
```

The Worker name in `wrangler.toml` is `solana-tokenisation-desk`. It is deliberately different from the live deployment. Rename it if you want the deploy to replace that worker.

### Optional configuration (no keys required)

| Variable | Used for |
| --- | --- |
| `COINGECKO_API_KEY` | A CoinGecko **Demo** key. It is sent only on the server fallback, as `x-cg-demo-api-key`, never to the browser and never to GeckoTerminal. If the key is rejected, the call is retried without it. |
| `SOLANA_RPC_URL` | An https RPC for the server fallback only. The default is `https://api.mainnet-beta.solana.com`. |

Set them with `npx wrangler secret put NAME`, or put them in `.dev.vars` for local dev (see `.dev.vars.example`). On Vercel, set the same names in Project Settings → Environment Variables. Never commit them.

## Deploy on Vercel

The same routes run as one Node.js Function. `public/` is the static output (`/static/*`, `/icon.svg`). `vercel.json` rewrites `/`, `/note`, `/method`, `/asset/:slug`, `/api/desk`, `/api/chart/:coinId` and any other path onto `api/index.js`, which calls the shared router in `src/routes.js`. Unknown assets and unknown paths return the same HTML 404 the Worker returns. No framework build is required. Wrangler stays a devDependency and is not installed on Vercel (`npm install --omit=dev`), so the Cloudflare CLI cannot fail the Vercel install. There are no production dependencies.

Import the Git repository (root is the project root). `vercel.json` sets the framework, install command and output directory. In the dashboard, use:

| Setting | Value |
| --- | --- |
| Framework Preset | Other |
| Root Directory | `./` |
| Build Command | empty (no build step) |
| Output Directory | `public` |
| Install Command | `npm install --omit=dev` |
| Node.js Version | 20.x or newer |

`COINGECKO_API_KEY` and `SOLANA_RPC_URL` stay optional. `/api/desk` can run for up to 60 seconds (`maxDuration` on `api/index.js`) because the server read spaces its calls to CoinGecko, GeckoTerminal and the Solana RPC.

`npx vercel dev` needs a Vercel login. The offline route check is `npm test`, which calls the Worker entry and the Vercel Function directly in Node.

## Known limitations

- **Top-holder concentration is not shown on the browser read.** The public RPC a browser can use (publicnode) does not serve `getTokenLargestAccounts` or `getProgramAccounts` without a personal token, so that column is left off instead of being filled with gaps.
- **OUSG shows zero Solana supply.** This is real: the mint that Ondo and CoinGecko publish has nothing in issue. It is labelled "No supply on this mint" and left out of the derived total.
- **BUIDL has no Solana pool** on GeckoTerminal. The cell says "No Solana pool", and the gap falls back to the peg gap against US$1.
- `api.mainnet-beta.solana.com` returns 403 to browsers (Origin header) and to shared Cloudflare IPs. The server fallback can come back without supplies unless `SOLANA_RPC_URL` points at a provider that accepts it.
- The free CoinGecko API is rate-limited. Opening many pages quickly in fresh tabs can hit 429. The page lists which source did not answer, and the tab cache avoids repeat calls.
- This is a research view. It is not an offer, a solicitation or a trading venue.
