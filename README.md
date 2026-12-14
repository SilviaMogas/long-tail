# Solana Tokenisation Desk

A research desk for a reader who needs a citable number on tokenised treasuries, tokenised equities or stablecoins on Solana, and needs it quickly, including on a phone. CoinGecko supplies the price. Solana mainnet supplies the supply. Where a pool exists, GeckoTerminal supplies the pool price. The desk multiplies supply by the CoinGecko price and labels that product as derived. When a source is silent, the page says **Not returned**. It does not fill the gap.

This is a research view from [Trust the Signal](https://www.trustthesignal.media/). It is not investment advice, an offer, or a solicitation.

- **Live:** https://long-tail-dun.vercel.app
- **Coming soon:** `longtail.trustthesignal.media` (DNS pending)
- **Repo:** https://github.com/SilviaMogas/long-tail
- **Hackathon:** Solana x CoinGecko Long Tail, track Analytics, Data & Media. Deadline Wednesday 16 December 2026, 03:59 Dubai.
- **Author:** Silvia Mogas / Trust the Signal
- **License:** MIT

## How Coingecko API is used

The desk calls the public CoinGecko API. No key is required.

- `GET /coins/markets` for the 13 coin ids, with 24 hour and 7 day change: the USD price, the changes, and the global market cap.
- `GET /coins/categories`: context for CoinGecko's tokenized-treasuries, tokenized-stock, xstocks-ecosystem and stablecoins categories.
- `GET /coins/{id}/market_chart?vs_currency=usd&days=7`, `30` or `90`: the chart on an asset page.
- GeckoTerminal `GET /api/v2/networks/solana/tokens/multi/{mints}`: the Solana pool price and reserve. CoinGecko documents GeckoTerminal as its public on-chain API.

**Derived Solana value** is mint supply times the CoinGecko price. It is labelled as derived. It is kept apart from CoinGecko's global market cap, which can cover more than one chain. The **pool gap** is the GeckoTerminal price minus the CoinGecko price, divided by the CoinGecko price, in basis points. A spread of 25 basis points or more is badged Premium or Discount. The footer attributes the figures to the CoinGecko API, GeckoTerminal and Solana mainnet.

## How Solana is used

Supply comes from `getMultipleAccounts` with `jsonParsed` encoding, four mints per call. That returns the raw supply, the decimals and the owning token program: SPL Token or Token-2022. The page names which one came back.

Where the RPC allows it, the server read also asks for `getTokenLargestAccounts`. For the three treasury mints it can run a `getProgramAccounts` census. xStocks and stablecoins are not scanned that way: the account set is too large for a page read. The public RPC a browser can call often refuses those scans, so the largest-account column is left off rather than filled with gaps.

Two gaps are real and are shown as such. **OUSG has zero supply** on the Solana mint Ondo and CoinGecko publish, so it is left out of the derived total. **BUIDL has no Solana pool** on GeckoTerminal. The cell says "No Solana pool", which is not a price of zero.

## What a reader can do

- **30-second summary.** Four figures at the top: derived Solana value on this desk, the largest category share, the biggest 24 hour move, and the UTC time of the read, plus one auto-generated sentence. The sentence is labelled auto-generated and is not a recommendation.
- **Cite this.** Copies a line with the figure, the source names, a UTC timestamp and a permalink. If the clipboard is refused, the line is shown on the page.
- **Category overview.** Derived Solana value for treasuries, xStocks and stablecoins, each as a share of this desk's total. A comparison with CoinGecko's global category cap is shown only when the two numbers can sit side by side, and it is labelled as a different measure.
- **Signals.** Auto-generated lines: the largest 24 hour move, the widest pool-versus-CoinGecko spread, the furthest one-dollar reference, and a supply change only when this browser kept an earlier read. If it did not, the line says so.
- **Table.** Search, chips for treasuries, xStocks and stablecoins, and sortable columns. A pool spread of 25 basis points or more is badged Premium or Discount. A 24 hour move of 3% or more is badged "24h move". The words carry the meaning. Colour does not.
- **Charts.** An asset page toggles 7, 30 and 90 days from CoinGecko `market_chart`. The latest pool spread is a sentence under the line. The line is not a pool history.
- **Export.** CSV and JSON of the rows on screen. `GET /api/desk` is the public JSON read. The [method page](https://long-tail-dun.vercel.app/method) lists the fields.
- **Share.** Each asset is `/asset/{slug}`, with Open Graph title, description and `/og.svg`, and a copy-link button.
- **Issuer pages.** `/issuer/{slug}` for BlackRock / Securitize, Ondo, Backed / xStocks, Circle, Tether and PayPal / Paxos. Combined Solana value, share of the desk, a bar per mint. An unknown slug is a 404.
- **Weekly signal.** The desk does not send email. It links to [The Signal Dispatch](https://www.trustthesignal.media/newsletter). `/feed.xml` is an Atom feed of the auto-generated note and the notable lines. **Watch**, stored in this browser, marks a later change in price or supply.
- **Embeds.** `/embed/desk` and `/embed/asset/{slug}` are small pages for an iframe (`frame-ancestors *`). Embed copies the iframe markup. Both link back to the desk.

![The desk, with the 30-second summary](docs/screenshots/desk-desktop.png)

![The summary on a phone](docs/screenshots/summary-mobile.png)

![Ondo: USDY priced, OUSG with no Solana supply](docs/screenshots/issuer-ondo.png)

![The embed card](docs/screenshots/embed-desk.png)

## Routes

| Route | What it returns |
| --- | --- |
| `/` | The desk: summary, category bars, signals, and the 13-asset table. |
| `/asset/{slug}` | One asset: mint, token program, figures, 7/30/90-day chart, pool spread, cite, watch, copy link, embed. Unknown slugs are a 404. |
| `/issuer/{slug}` | One issuer's mints and derived Solana value. Slugs: `blackrock`, `ondo`, `backed`, `circle`, `tether`, `paypal`. |
| `/note` | The weekly note, written from the current read. Every sentence uses a figure that came back. |
| `/method` | Endpoints, what is derived, the mint list, the JSON shape, the feed and the embeds. |
| `/embed/desk` | The 30-second summary, for an iframe. |
| `/embed/asset/{slug}` | One asset, for an iframe. Unknown slugs are a 404. |
| `/feed.xml` | Atom feed. Author: Trust the Signal. |
| `GET /api/desk` | The server read as JSON: `fetchedAt`, `slot`, `rpcHost`, `usedCoinGeckoKey`, `categories`, `assets`, `failures`. A missing figure is `null`. |
| `GET /api/chart/{coinId}?days=7` | `[{t, price}]` for a coin on this desk. `days` may be 7, 30 or 90. Anything else is read as 7. An unknown coin is `404`. |

## Data and method

Three public sources. No key is required.

| Source | Call | What it contributes |
| --- | --- | --- |
| CoinGecko | `GET /coins/markets` for all 13 ids, with 24h and 7d change | USD price, changes, global market cap |
| CoinGecko | `GET /coins/categories` | Context for tokenized treasuries, tokenized stocks, the xStocks ecosystem, and stablecoins |
| CoinGecko | `GET /coins/{id}/market_chart?vs_currency=usd&days=7\|30\|90` | The asset chart |
| GeckoTerminal | `GET /api/v2/networks/solana/tokens/multi/{mints}` | Solana pool price and reserve. A token with no pool price is **No Solana pool**, not a price of zero |
| Solana | `getMultipleAccounts` (jsonParsed), four mints per call | Supply, decimals, token program (SPL Token or Token-2022) |

The browser does the primary read. Public CoinGecko, GeckoTerminal and `solana-rpc.publicnode.com` allow that. Calls are spaced (CoinGecko about 1.1 s, GeckoTerminal 0.7 s, RPC 0.35 s), and a 429 is retried once. A useful read stays in the tab for about eight minutes. Each chart window stays for about 15 minutes.

If the browser read returns no prices and no supplies, the page calls `/api/desk`. The server keeps a successful desk read for about 90 seconds and a non-empty chart for about five minutes. A different RPC or CoinGecko key does not reuse the wrong entry.

**Derived figures**

- **Solana value** = on-chain supply × CoinGecko price. It is not CoinGecko's market cap, which is global and can cover several chains.
- **Pool gap** = (GeckoTerminal price − CoinGecko price) / CoinGecko price, in basis points.
- **Peg gap**, for BUIDL, USDC, USDT and PYUSD, = CoinGecko price against US$1, in basis points. USDY and OUSG are not scored as a one-dollar peg.

Supply maths uses BigInt on the raw integer, then scales by the decimals.

### Optional environment variables

Neither is required. The desk runs without them.

| Variable | Used for |
| --- | --- |
| `COINGECKO_API_KEY` | A CoinGecko Demo key, sent only on the server fallback as `x-cg-demo-api-key`. Never to the browser, never to GeckoTerminal. A rejected key is retried without it. |
| `SOLANA_RPC_URL` | An https RPC for the server fallback only. The default is `https://api.mainnet-beta.solana.com`. A non-https value is ignored. |

On Cloudflare: `npx wrangler secret put NAME`, or `.dev.vars` for local dev (see `.dev.vars.example`). The same two names, still optional, are listed in `.env.example` for a local `.env`. On Vercel: Project Settings → Environment Variables. Do not commit either value.

### Caveats

- **OUSG has zero supply on the Solana mint** Ondo and CoinGecko publish. The page says "No supply on this mint" and leaves it out of the derived total.
- **BUIDL has no Solana pool** on GeckoTerminal. The cell says "No Solana pool". The gap falls back to the peg against US$1.
- **Largest accounts are often absent on the browser read.** The public RPC a browser can call does not serve `getTokenLargestAccounts` or `getProgramAccounts` without a personal token. The column is left off. On a server RPC that allows it, the three treasury mints can be counted. xStocks and stablecoins are not scanned that way: the account set is too large for a page read.
- **`api.mainnet-beta.solana.com` returns 403** to browsers (they send Origin) and often to shared server addresses. The browser uses `solana-rpc.publicnode.com` for supply. The server fallback can come back without supplies unless `SOLANA_RPC_URL` points at a host that accepts it.
- The free CoinGecko API is rate-limited. A burst of fresh tabs can return 429. The page names the source that did not answer.

## Assets (13)

Each mint is the Solana address CoinGecko returned in `platforms.solana` on 12 December 2026. USDY and OUSG match the addresses Ondo publishes. BUIDL matches the address BlackRock publishes.

| Symbol | Issuer | CoinGecko id | Solana mint |
| --- | --- | --- | --- |
| BUIDL | BlackRock / Securitize | blackrock-usd-institutional-digital-liquidity-fund | `GyWgeqpy5GueU2YbkE8xqUeVEokCMMCEeUrfbtMw6phr` |
| USDY | Ondo | ondo-us-dollar-yield | `A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6` |
| OUSG | Ondo | ousg | `i7u4r16TcsJTgq1kAG8opmVZyVnAKBwLKu6ZPMwzxNc` |
| SPYx | Backed / xStocks | sp500-xstock | `XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W` |
| QQQx | Backed / xStocks | nasdaq-xstock | `Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ` |
| NVDAx | Backed / xStocks | nvidia-xstock | `Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh` |
| TSLAx | Backed / xStocks | tesla-xstock | `XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB` |
| AAPLx | Backed / xStocks | apple-xstock | `XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp` |
| MSFTx | Backed / xStocks | microsoft-xstock | `XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX` |
| GOOGLx | Backed / xStocks | alphabet-xstock | `XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN` |
| USDC | Circle | usd-coin | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` |
| USDT | Tether | tether | `Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB` |
| PYUSD | PayPal / Paxos | paypal-usd | `2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo` |

## Architecture

One router, two hosts. `src/routes.js` builds the pages, `/api/desk`, `/api/chart` and `/feed.xml`. The Cloudflare Worker (`src/worker.js`) and the Vercel function (`api/index.js`) both call it. `vercel.json` rewrites the dynamic routes onto that function. Static files in `public/` (CSS, browser JS, icon, Open Graph image) are served beside it.

```
public/static/core.js   asset list, clients, maths, formatting, citations, Atom feed
public/static/app.js    browser renderer: desk, note, asset, issuer, embeds
public/static/desk.css  Trust the Signal: paper, ink, signal red, Playfair, Lora, Barlow Condensed
src/routes.js           shared routing
src/worker.js           Cloudflare entry
api/index.js            Vercel entry
vercel.json             rewrites and static output directory public/
```

The wordmark links to [trustthesignal.media](https://www.trustthesignal.media/).

## Run locally

```bash
npm install
npx wrangler dev          # http://localhost:8787
```

Node 20 or newer. There are no production dependencies. Wrangler is a devDependency.

## Test

```bash
npm test                  # offline: asset list, maths, citations, feed, every server route
npm run test:live         # live read of all 13 assets from Node
npm run test:worker       # with wrangler dev running
```

`npm test` does not call CoinGecko or Solana. `npx vercel dev` needs a Vercel login. The same route checks run in Node against the Worker entry and the Vercel function.

## Deploy

**Vercel** (the live site). Framework preset **Other**. Root `./`. Build command empty. Output directory `public`. Install command `npm install --omit=dev`. Node.js 20.x or newer. `vercel.json` already sets the framework, the install command and the output directory. `/api/desk` may run for up to 60 seconds.

**Cloudflare**

```bash
npx wrangler login
npx wrangler deploy
```

The Worker name in `wrangler.toml` is `solana-tokenisation-desk`, chosen so a deploy from this repo does not replace another worker by accident.

## Credit

Built in December 2026 for the Solana x CoinGecko Long Tail hackathon, Analytics, Data & Media.

[Trust the Signal](https://www.trustthesignal.media/), published from New York. Newsletter: [The Signal Dispatch](https://www.trustthesignal.media/newsletter).

MIT License. This desk is not investment advice.
