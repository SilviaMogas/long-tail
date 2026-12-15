# Demo script: "Can you get out?" (3:00)

Replace the figures with the ones the live page shows on the day you record. They change with every read.

**[0:00–0:20] Hook.** *Screen: an xStock or USDY promo, then the desk's dark hero.*
"Tokenised stocks and treasuries on Solana are sold as liquid: buy any time, sell any time. But selling needs someone to buy from you, and nobody shows you whether that someone exists — before you buy. So I built the exit test."

**[0:20–0:45] One number.** *Screen: the hero figure and the 100-square tank.*
"For every hundred dollars of tokenised stocks issued on Solana, about two dollars eighty sits in a Solana pool you could sell into. The tank is a hundred dollars issued. The water is what you can actually sell into. The rest is issued with nothing behind it on-chain."

**[0:45–1:10] What this is for.** *Screen: the plain-words section under the hero.*
"Say you hold fifty thousand dollars of a tokenised stock. This desk answers one of three ways. You can get out — small next to the pools. You would move the price — a large share of them. Or no Solana exit — there is no pool here at all, and the way out is the issuer. Before you buy, it tells you whether you can sell."

**[1:10–1:35] Check my wallet.** *Screen: connect or paste an address; the verdicts appear.*
"Make it personal. I paste any Solana address — nothing is signed, it is read-only — and for every tokenised asset the wallet holds, the desk gives the verdict. This one holds a position that is a large share of the pool: it would move the price on the way out. That is the conversation to have before buying, not after."

**[1:35–2:00] The exit risk map.** *Screen: the map, pause on the bottom-left corner.*
"Every stock and treasury, placed by its 24-hour move against how much of it sits in pools. Bottom left is the crowded door: price falling, pool thin. Today that is AAPLx. It is a picture of the last 24 hours — not a forecast, and no buy or sell signal."

**[2:00–2:25] Drill down.** *Screen: `/asset/nvdax?size=250000`, the pools table; then BUIDL in the ranking.*
"On an asset page, the pools behind the number: which DEX, the reserve, the 24-hour volume, my position as a share of each pool. And the extreme case: BUIDL, about three hundred and sixty million dollars on Solana, has no Solana pool at all. Its exit is redemption with the issuer, not a DEX."

**[2:25–2:45] How it is built.** *Screen: `/method`, then the footer.*
"Supply comes straight from the Solana mint. Price from the CoinGecko API, pool reserves and volume from GeckoTerminal, CoinGecko's on-chain API. When a source is silent, the page says Not returned. Nothing is filled in."

**[2:45–3:00] Close.** *Screen: Cite this, then the embed card.*
"For holders sizing a trade, treasurers writing a risk memo, and writers who need a number they can cite. Tokenised is not the same as tradeable. Size the exit before the entry."

Before recording: open the page once and wait a minute. The free APIs can rate-limit a burst of fresh loads.
