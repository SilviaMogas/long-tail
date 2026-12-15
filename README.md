# Can you get out? The exit test for tokenised assets on Solana

**Tokenised is not the same as tradeable.** Tokenised treasuries, stocks and dollars are sold on Solana as on-chain and liquid. The token is on-chain. The market often is not. This desk answers one question per asset, before anyone buys: **for every US$100 in issue on Solana, how many dollars sit in Solana pools that a holder could sell into?** Then it checks the reader's own position size against those pools.

- Supply comes from the Solana mint (mainnet RPC). Price comes from CoinGecko. Pool reserve and 24 hour volume come from GeckoTerminal, CoinGecko's on-chain API.
- When a source is silent, the page says **Not returned**. A token with no Solana pool is shown as **No Solana pool**, which is a real answer, not a gap.

This is a research view from [Trust the Signal](https://www.trustthesignal.media/). It is not investment advice, an offer, or a solicitation.

- **Live:** https://longtail.trustthesignal.media (also https://long-tail-dun.vercel.app)
- **Demo script:** [docs/demo-script.md](docs/demo-script.md)
- **Repo:** https://github.com/SilviaMogas/long-tail
- **Hackathon:** Solana x CoinGecko Long Tail, track Analytics, Data & Media.
- **Customer journey:** [docs/customer-journey.md](docs/customer-journey.md)
- **Author:** Silvia Mogas / Trust the Signal
- **License:** MIT

## The problem

A reader who wants to buy an xStock, a yield token or a tokenised fund on Solana sees a price and a market cap. A big market cap reads as "liquid". It is not the same thing. To find out whether there is anything to sell into on Solana, they have to open GeckoTerminal pool by pool, read the supply on Solscan, and divide by hand. Most people skip that step. They find out when they try to sell.

What one read of this desk showed, on 14 December 2026 (figures move with every read; check the live page):

- Tokenised equities on Solana: about **US$2.79 in pools for every US$100 in issue**.
- The thinnest pooled xStock was AAPLx at about **US$0.95 per US$100**.
- **BUIDL**, about US$366m on Solana by this desk's reading, **has no Solana pool at all**. Its exit is redemption with the issuer, not a DEX.

## Value proposition

**Size the exit before the entry.** One figure per asset (US$ in Solana pools per US$100 in issue), one box for your position size, the individual pools behind it, and a Cite button on every number, with the source and the UTC time of the read.

## Who it is for, and why they would use it

| Target user | Their question | Why this desk and not what they use today |
| --- | --- | --- |
| **Solana holders buying tokenised stocks and yield tokens** (retail and DeFi users of xStocks, USDY and similar) | "If I put US$25k in, can I get out on Solana?" | GeckoTerminal shows pools, Solscan shows supply, CoinGecko shows price. None of them puts the three together or checks a position size. Here it is one number and one input. |
| **DAO and company treasurers** holding tokenised T-bills | "Which of these can we unwind on-chain, and which only through the issuer?" | Issuer pages describe redemption. Dashboards show issuance. This desk shows which tokens have an on-chain exit at all, with a citable line for the risk memo. |
| **Writers and analysts** covering tokenisation | "Is RWA on Solana real liquidity, or only issuance?" | Issuance totals are everywhere. Cover (pools against issuance) is not. The desk gives a citable figure, an embeddable card, an auto-written note and an Atom feed. |

**What is different.** RWA dashboards report how much has been tokenised. DEX screeners report pools one at a time. This desk divides one by the other, per asset and per category, ranks the thinnest first, and lets the reader test their own size. As far as the author has found, no public tool shows this ratio for tokenised assets on Solana. That has not been exhaustively verified.

## What a reader does

1. Opens the desk. The headline is the question: **Can you get out?** One auto-written sentence gives the equity-wide cover, the thinnest asset and any asset with no pool.
2. Reads three cards: treasuries, tokenised equities and stablecoins, each in US$ in pools per US$100 in issue. Stablecoins are there for scale: they are what a holder usually exits into.
3. Types a position size. Every asset shows that size as a share of its Solana pool reserve, in plain bands from "under 1%" to "larger than every Solana pool for this token". The size stays in the browser and can be shared as `?size=250000`.
4. Checks a wallet. **Check my wallet** connects Phantom or Solflare, or takes any pasted Solana address. The desk finds the tracked assets that wallet holds, prices them with CoinGecko and gives a verdict per asset: "You can get out", "You would move the price", "No Solana exit". It is read-only: nothing is signed and no transaction is asked for.
5. Reads the exit risk map. Each tokenised stock and treasury is placed by its 24 hour CoinGecko move against its US$ in Solana pools per US$100. Bottom left is the crowded door: price falling, pool thin. It shows the last 24 hours. It is not a forecast and gives no buy or sell signal.
6. Reads the wire. The latest Trust the Signal market reporting, from the trustthesignal.media RSS feed, sits next to five live on-chain lines written from the read: thinnest exit, no Solana exit, hottest pool, biggest 24 hour move and deepest exit.
7. Opens an asset. The page lists the Solana pools behind the figure, by DEX, with reserve, 24 hour volume and the position as a share of each pool.
8. Shares, cites, embeds or follows. "Share on X" posts the headline figure. Every figure has a Cite button. `/embed/desk` and `/embed/asset/{slug}` are iframe cards. `/feed.xml` carries the exit test line.

What it is not: a quote or a price-impact model. The price a trade gets depends on routing, and a pool's reserve counts both sides of the pair, so the check is generous, not strict. Issuer redemption, centralised exchanges and other chains are not counted, and the page says so.

## How Coingecko API is used

The desk calls the public CoinGecko API. No key is required.

- The exit test multiplies the CoinGecko price by the Solana supply to get the value in issue, and divides the GeckoTerminal pool reserve by it.
- `GET /coins/markets` for the 13 coin ids, with 24 hour and 7 day change: the USD price, the changes, and the global market cap.
- `GET /coins/categories`: context for CoinGecko's tokenized-treasuries, tokenized-stock, xstocks-ecosystem and stablecoins categories.
- `GET /coins/{id}/market_chart?vs_currency=usd&days=7`, `30` or `90`: the chart on an asset page.
- GeckoTerminal `GET /api/v2/networks/solana/tokens/multi/{mints}`: the Solana pool price, `total_reserve_in_usd` and `volume_usd.h24` for all 13 mints in one call. CoinGecko documents GeckoTerminal as its public on-chain API.
- GeckoTerminal `GET /api/v2/networks/solana/tokens/{mint}/pools`: the individual Solana pools on an asset page, with DEX, reserve and 24 hour volume.

**Derived Solana value** is mint supply times the CoinGecko price. It is labelled as derived. It is kept apart from CoinGecko's global market cap, which can cover more than one chain. The **pool gap** is the GeckoTerminal price minus the CoinGecko price, divided by the CoinGecko price, in basis points. A spread of 25 basis points or more is badged Premium or Discount. The footer attributes the figures to the CoinGecko API, GeckoTerminal and Solana mainnet.

## How Solana is used

Supply comes from `getMultipleAccounts` with `jsonParsed` encoding, four mints per call. That returns the raw supply, the decimals and the owning token program: SPL Token or Token-2022. The page names which one came back.

Where the RPC allows it, the server read also asks for `getTokenLargestAccounts`. For the three treasury mints it can run a `getProgramAccounts` census. xStocks and stablecoins are not scanned that way: the account set is too large for a page read. The public RPC a browser can call often refuses those scans, so the largest-account column is left off rather than filled with gaps.

**Wallet check.** The public RPC a browser can call refuses `getTokenAccountsByOwner`, so the page derives each wallet's associated token account itself, for every desk mint under both SPL Token and Token-2022. It uses SHA-256 and an ed25519 curve check, the same rule as `findProgramAddress`. It then reads those accounts with `getMultipleAccounts`, ten per call, which is the public RPC's limit. A balance held in a token account that is not the associated one is not found, and the page does not claim otherwise.

Two gaps are real and are shown as such. **OUSG has zero supply** on the Solana mint Ondo and CoinGecko publish, so it is left out of the derived total. **BUIDL has no Solana pool** on GeckoTerminal. The cell says "No Solana pool", which is not a price of zero.

## Other desk features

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

![The exit test on the desk: cover per category, ranked thinnest first](docs/screenshots/desk-desktop.png)

![An asset page: a US$250k position against NVDAx's Solana pools](docs/screenshots/asset-exit.png)

![The exit test on a phone](docs/screenshots/summary-mobile.png)

![Ondo: USDY priced, OUSG with no Solana supply](docs/screenshots/issuer-ondo.png)

![The embed card](docs/screenshots/embed-desk.png)

## Routes

| Route | What it returns |
| --- | --- |
| `/` | The desk: the exit figure and pool tank, Check my wallet, the wire, the exit ranking with a position size, the summary, signals and the 13-asset table. |
| `/asset/{slug}` | One asset: mint, token program, figures, 7/30/90-day chart, pool spread, cite, watch, copy link, embed. Unknown slugs are a 404. |
| `/issuer/{slug}` | One issuer's mints and derived Solana value. Slugs: `blackrock`, `ondo`, `backed`, `circle`, `tether`, `paypal`. |
| `/note` | The weekly note, written from the current read. Every sentence uses a figure that came back. |
| `/method` | Endpoints, what is derived, the mint list, the JSON shape, the feed and the embeds. |
| `/embed/desk` | The 30-second summary, for an iframe. |
| `/embed/asset/{slug}` | One asset, for an iframe. Unknown slugs are a 404. |
| `/feed.xml` | Atom feed. Author: Trust the Signal. |
| `GET /api/desk` | The server read as JSON: `fetchedAt`, `slot`, `rpcHost`, `usedCoinGeckoKey`, `categories`, `assets`, `failures`. A missing figure is `null`. |
| `GET /api/pools/{slug}` | The Solana pools GeckoTerminal lists for one desk asset, largest reserve first. Server fallback for the asset page. An unknown slug is `404`. |
| `GET /api/wire` | Up to six headlines from the Trust the Signal RSS feed: `[{title, link, date}]`. Only links on trustthesignal.media are kept. Cached ten minutes; `[]` if the feed does not answer. |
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

- **Pool cover** = GeckoTerminal total reserve for the token on Solana / (Solana supply × CoinGecko price), written as US$ per US$100. Under US$1 per US$100 is marked Thin (this desk's threshold). A listed token with no pool has a cover of zero.
- **Size check** = the reader's position / pool reserve. A comparison of sizes, not a quote.

- **Solana value** = on-chain supply × CoinGecko price. It is not CoinGecko's market cap, which is global and can cover several chains.
- **Pool gap** = (GeckoTerminal price − CoinGecko price) / CoinGecko price, in basis points.
- **Peg gap**, for BUIDL, USDC, USDT and PYUSD, = CoinGecko price against US$1, in basis points. USDY and OUSG are not scored as a one-dollar peg.

Supply maths uses BigInt on the raw integer, then scales by the decimals.

### Optional environment variables

Neither is required. The desk runs without them.

| Variable | Used for |
| --- | --- |
| `COINGECKO_API_KEY` | A CoinGecko Demo key, sent only on the server fallback as `x-cg-demo-api-key`. Never to the browser, never to GeckoTerminal. A rejected key is retried without it. |
| `COINGECKO_PRO_API_KEY` | A paid CoinGecko key (the hackathon Analyst plan). When set it wins over the Demo key: the server fallback calls `pro-api.coingecko.com` with `x-cg-pro-api-key`. Same rules: never to the browser, never to GeckoTerminal, and a rejected key is retried keyless on the public API. `/api/desk` reports `coinGeckoPlan` (`pro`, `demo` or `null`). |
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
