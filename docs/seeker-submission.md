# Long Tail × CoinGecko — Seeker Mobile Apps track, submission draft

## Architecture notes for the review

- **Reads run through the desk's own backend.** The app calls `GET /api/desk` and `GET /api/pools/{slug}` on `longtail.trustthesignal.media` — a small proxy the project controls. No API key ships in the APK; nothing secret exists client-side to extract.
- **The wallet scan is server-side too.** `GET /api/wallet/{address}` answers which desk mints a connected wallet holds. The public browser RPC blocks owner token-account scans; the server read on `api.mainnet-beta.solana.com` does not. Holdings are the same public information a block explorer shows — the scan is read-only and nothing is ever signed for it.
- **The one signature** is the off-chain proof of ownership through Mobile Wallet Adapter (sign-in style message, costs nothing, never hits the chain) — the same flow a trading desk uses for proof of funds.

## Project name

**Trust the Signal Desk — the exit test in your pocket**

## Track

Seeker Mobile Apps ($16,442)

## One-liner

A native Solana mobile app that answers one question per tokenised asset — if you needed to sell, is there anywhere to sell? — and tests your own wallet against it, read-only, through Mobile Wallet Adapter.

## The problem

Tokenised stocks and treasuries on Solana are sold as liquid: buy any time, sell any time. But selling on Solana needs a pool — money sitting in a DEX, ready to take the other side. The gap between issued value and exit liquidity is invisible to holders. On the web desk we showed US$2.80 of pool per US$100 of tokenised equities. This app puts the test in the pocket of the person who actually holds these tokens on a Seeker.

## What the app does

- **The desk, mobile** — every tokenised stock, treasury and stablecoin on Solana, ranked shallowest exit first. Per asset: the largest exit inside a 2% and 5% price-impact band, computed live with the same constant-product maths the pools run on — the question a Wall Street desk asks, applied to on-chain liquidity.
- **Asset detail** — CoinGecko price and 24h move, issued supply straight from the Solana mint, pool cover per US$100, and the actual pools behind the number.
- **Check my wallet** — connect through Mobile Wallet Adapter; the app asks for one off-chain `signMessages` proof-of-ownership signature (nothing is sent on-chain, it costs nothing — the same flow a trading desk uses for proof of funds). Then one verdict per tokenised asset the wallet holds: *you can get out*, *you would move the price*, or *no Solana exit at all*.

## Requirements compliance

| Requirement | How it is met |
| --- | --- |
| Official template | Scaffolded with `npx solana-mobile@latest create`, template `expo-kit-wallet` from templates.solanamobile.com |
| Native Android | Expo / React Native development build (`expo prebuild` + Gradle `assembleDebug`). Not a wrapped web app or PWA |
| Working wallet flow | Mobile Wallet Adapter connect **and sign**: the wallet check is gated behind a real `signMessages` proof-of-ownership signature |
| CoinGecko at the core | Prices, moves, market caps from the CoinGecko API; pool reserves and volumes from GeckoTerminal — attributed in the About screen and in the data disclaimers. No other market-data source |
| No API key in the APK | All reads go through the desk's own backend (`longtail.trustthesignal.media/api/…`, Vercel), which holds any keys server-side; the APK ships nothing secret |
| Deployed | Live against Solana mainnet mints and mainnet pools |

## Links

- Repo: `SilviaMogas/long-tail`, directory `seeker/`
- Companion web desk: https://longtail.trustthesignal.media
- Demo video: (record — connect, sign, verdicts)

## Honest limits

Constant-product pool maths are the arithmetic floor of the exit, not a quote: real pools concentrate liquidity, route across venues and charge fees. Issuer redemption, OTC desks and other chains are out of scope. Nothing in the app is investment advice.
