# Submission draft: Long Tail hackathon — Analytics, Data & Media track

Fill the form fields from this file. Figures move with every read; quote the ones the live page shows on submission day.

## Project name
**Can you get out? — the exit test for tokenised assets on Solana** (working repo name: long-tail)

## Tagline (one line)
Tokenised is not the same as tradeable. This desk tells you whether you can sell before you buy.

## Short description (~100 words)
Tokenised stocks, treasuries and dollars are sold on Solana as on-chain and liquid. The token is on-chain; the market often is not. This desk answers one question per asset, live: for every US$100 in issue on Solana, how many dollars sit in Solana pools a holder could sell into? Supply comes from the Solana mint, price from the CoinGecko API, pool reserves and volume from GeckoTerminal. A holder types their position or connects a wallet read-only, and gets a verdict per asset: you can get out, you would move the price, or no Solana exit. On one read: US$2.82 per US$100 for tokenised equities, and BUIDL — US$366m on Solana — with no pool at all.

## The problem
A big market cap reads as "liquid". It is not the same thing. To learn whether there is anything to sell into on Solana, a holder today has to open GeckoTerminal pool by pool, read supply on Solscan, and divide by hand. Most people skip that step. They find out when they try to sell. No public tool shows the ratio of pool liquidity to issuance for tokenised assets on Solana (not exhaustively verified — say "as far as we have found").

## The solution
One figure per asset — US$ in Solana pools per US$100 in issue — ranked thinnest first, with:
- a position-size test and a read-only wallet check (Phantom/Solflare or any pasted address, nothing signed) returning one of three verdicts per asset;
- an exit risk map (24h CoinGecko move against pool cover — the crowded-door quadrant, explicitly not a forecast);
- **the two per cent read**: the largest exit inside a 2% and a 5% price-impact band per asset, computed live with the constant-product maths the pools themselves run on — market depth, asked the way an equity desk would ask it (AAPLx: US$50m issued, roughly US$2.5k inside the 2% band on a recent read);
- a live market tape across the masthead, in the publication's own editorial branding;
- a wire pairing Trust the Signal editorial with five auto-written on-chain lines;
- a cite button on every figure (source + UTC time), embeddable cards, an auto-generated weekly note and an Atom feed.

## Why it fits Analytics, Data & Media
CoinGecko's API is the core of the product, not a decoration: price times on-chain supply produces the issuance figure the whole desk divides into. GeckoTerminal (CoinGecko's on-chain API) supplies pool reserves and volume. Solana mainnet supplies mint supply and wallet holdings. None of the three answers "can you get out?" alone; the desk is the join. The media layer is native: every figure is citable, embeddable and feed-readable, and the page writes its own note from each read — built by a working financial journalist as infrastructure for her own newsroom.

## Tech
Static-first client app (no framework), Cloudflare Worker / Vercel serverless fallback, zero API keys in the repo, tests included. Reads run in the visitor's browser against the public CoinGecko API, GeckoTerminal and public Solana RPCs; when a source is silent the page says "Not returned" rather than inventing a number.

## Links
- Live: https://longtail.trustthesignal.media (also https://long-tail-dun.vercel.app)
- Repo: https://github.com/SilviaMogas/long-tail
- Demo script: docs/demo-script.md — video: [LINK WHEN RECORDED]
- Method: /method on the live desk

## Honest limits (judges respect these)
The two per cent read is the constant-product floor of the exit, not a quote: real pools concentrate liquidity, route across venues and charge fees. A pool reserve counts both sides, so the raw size check is generous. Issuer redemption, CEXs and other chains are out of scope, and the page says so. The "no other tool" claim is not exhaustively verified.
