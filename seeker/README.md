# Trust the Signal Desk — Seeker mobile app

The exit test in your pocket. A native Android app for Solana Mobile Seeker that answers one question per tokenised asset on Solana: **if you needed to sell, is there anywhere to sell?**

Built for the Solana × CoinGecko Long Tail hackathon, Seeker Mobile Apps track.

## What it does

- **The desk** — the two per cent read, mobile: every tokenised stock, treasury and stablecoin on Solana ranked by how shallow its exit is. For each asset, the largest exit inside a 2% and 5% price-impact band, computed live with the same constant-product maths the pools themselves run on.
- **Asset detail** — price, issued supply on Solana, pool cover per US$100, the pools behind the number.
- **Check my wallet** — connect through Mobile Wallet Adapter, sign one off-chain proof-of-ownership message (nothing is ever sent on-chain; it costs nothing), and get one verdict per tokenised asset the wallet holds: *you can get out*, *you would move the price*, or *no Solana exit*.

## Requirements compliance

- **Official template** — scaffolded with `npx solana-mobile@latest create`, template `expo-kit-wallet` from templates.solanamobile.com. Mobile Wallet Adapter came pre-wired.
- **Native Android** — Expo / React Native development build (`expo prebuild` + Gradle). Not a wrapped web app.
- **Working wallet flow** — connect and sign through Mobile Wallet Adapter: `src/features/desk/ui/wallet-exit-screen.tsx` gates the wallet read behind a real `signMessages` proof-of-ownership signature.
- **CoinGecko at the core** — prices, 24h moves and market caps come from the CoinGecko API; pool reserves and volumes from GeckoTerminal (CoinGecko's on-chain API). Attribution in the About screen and wherever figures are shown. No other market-data source is used.
- **No API key in the APK** — reads go through the desk's own backend (`https://longtail.trustthesignal.media/api/…`, the same Vercel deployment as the web desk), which holds any keys server-side. Nothing secret ships in the app or this repo.
- **Deployed** — reads live Solana mainnet mints and mainnet pools; the backend serves live mainnet data.

## Build

```
npm install
npx expo prebuild --platform android   # generates android/
cd android && ./gradlew assembleDebug  # or: npm run android:build
```

Development build (not Expo Go — Mobile Wallet Adapter needs native modules). Test on an emulator with `npx solana-mobile device install fakewallet`, or on a Seeker.

## Honest limits

Pool maths are the arithmetic floor of the exit, not a quote: real pools concentrate liquidity, route across venues and charge fees. Issuer redemption, OTC desks and other chains are out of scope. Nothing in the app is investment advice.
