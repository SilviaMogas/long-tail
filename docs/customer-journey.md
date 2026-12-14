# Customer journey: the exit test

**Problem.** Tokenised treasuries, stocks and dollars are sold on Solana as "on-chain and liquid". The token is on-chain. That does not mean the market is. A holder can see the supply and the price, but no page puts the two next to the question that matters before buying: if I need to sell on Solana, is there anything to sell into?

**What the desk answers.** For each tokenised asset, how many dollars sit in Solana pools for every US$100 in issue on Solana, and what a given position size is against those pools. Supply comes from the Solana mint, price from CoinGecko, and pool reserve and volume from GeckoTerminal (CoinGecko's on-chain API).

**Value proposition.** *Size the exit before the entry.* One number per asset, "US$ in pools per US$100 in issue", plus a position check, all citable, with the source named for every figure and "Not returned" when a source is silent.

## Who uses it

| Persona | Job to be done | Before | With the desk |
| --- | --- | --- | --- |
| **Holder / DeFi user** about to buy an xStock or a yield token | "If I put US$25k in, can I get out on Solana?" | Opens GeckoTerminal pool by pool and Solscan for supply, then does the maths by hand, or does not check at all | Types US$25k once. Every asset shows the position as a share of its Solana pool reserve, ranked thinnest first |
| **DAO or company treasurer** parking cash in tokenised T-bills | "Which treasury token can we unwind on-chain, and which only through the issuer?" | Reads issuer docs; on-chain exit is an assumption | Sees that BUIDL has no Solana pool (exit = issuer redemption) and USDY's cover in US$ per US$100, with a citable line for the risk memo |
| **Writer or analyst** covering tokenisation | "Is the RWA-on-Solana story real liquidity or just issuance?" | Quotes issuance totals from press releases | Quotes "tokenised equities on Solana: US$X in pools per US$100 in issue", with a Cite button, an embed, the weekly note and an Atom feed |

## Journey (holder, the main path)

| Stage | What they do | What they see | Touchpoint | Emotion |
| --- | --- | --- | --- | --- |
| 1. Trigger | Sees an xStock or USDY promoted on X or in a wallet as "trade 24/7 on Solana" | A price and a market cap | X, wallet, newsletter | Curious, a bit sceptical |
| 2. Arrive | Opens the desk from a shared link, a citation or an embed in an article | Headline: **Can you get out?** and one auto-written sentence with the equity-wide cover and the thinnest asset | `/`, `/embed/desk` | "That is the question I had" |
| 3. Understand | Reads the three category cards | Treasuries, equities, stablecoins, each as US$ in pools per US$100 in issue | Exit test panel | Orientation in 10 seconds |
| 4. Personalise | Types their position size | Each asset says "US$25k is 2.1% of pool reserve", with plain bands from "under 1%" to "larger than every pool" | Size check (kept in their browser, shareable as `?size=`) | In control |
| 5. Drill down | Opens one asset | The position against that asset, and the individual Solana pools with DEX, reserve and 24h volume | `/asset/{slug}` | Confident or warned |
| 6. Decide | Buys a smaller size, picks a deeper asset, or plans to redeem through the issuer | The desk does not recommend; it shows the size of the door | Off the desk | Informed |
| 7. Share / return | Copies a citation, embeds the card, follows the feed, sets Watch | Citable lines with source and UTC time; "Changed since the last visit" on return | Cite, Embed, `/feed.xml`, Watch | Trust, repeat use |

## Pain points removed

- **Scattered data.** Supply (Solana RPC), price (CoinGecko) and pool reserve (GeckoTerminal) used to be three tabs and a spreadsheet. Now it is one row.
- **False liquidity signal.** A large market cap reads as "liquid". The cover figure separates issuance from tradeable depth.
- **Unsourced claims.** Every figure carries its source and read time, and a gap is shown as a gap.

## What it is not

Not a quote and not a price-impact estimate: the price a trade gets depends on routing. Issuer redemption, centralised exchanges and other chains are not counted, and the page says so. Not a recommendation.

## Success signals (to measure after the hackathon)

- Share of visits that change the position size (the core action).
- Asset-page drill-downs per visit.
- Citations copied and embeds placed (the media loop).
- Return visits with Watch set.
