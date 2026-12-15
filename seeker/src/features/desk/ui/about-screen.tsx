import { ScrollView, Text, View } from 'react-native'

import { brand } from './brand'

function Paragraph({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontSize: 14, color: brand.muted, lineHeight: 21, marginBottom: 14 }}>{children}</Text>
}

function Heading({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontSize: 17, fontWeight: '800', color: brand.ink, marginTop: 10, marginBottom: 8 }}>{children}</Text>
}

export function AboutScreen() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: brand.bone }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ fontSize: 11, letterSpacing: 2, color: brand.red, fontWeight: '700', marginBottom: 4 }}>METHOD</Text>
      <Text style={{ fontSize: 28, fontWeight: '900', color: brand.ink, marginBottom: 12 }}>How a figure gets here</Text>

      <Heading>The question</Heading>
      <Paragraph>
        Tokenised stocks and treasuries on Solana are sold as liquid. But selling on Solana needs a pool — money
        sitting in a decentralised exchange, ready to take the other side. If the pool is small and your position is
        big, you either cannot sell, or you push the price down doing it. This app answers one question per asset:
        of every US$100 issued on Solana, how many dollars sit where a holder could actually sell?
      </Paragraph>

      <Heading>The two per cent read</Heading>
      <Paragraph>
        How a trading desk on Wall Street would ask it: not what is it worth, but what size can you trade before you
        move the price. The app takes the aggregated Solana pool reserves, assumes a balanced pool — the quote side
        holds half — and applies the constant-product invariant the pools themselves run on. It reports the largest
        exit inside a two per cent and a five per cent price-impact band. Real pools concentrate liquidity, route
        across venues and charge fees, so this is the arithmetic floor of the exit, not a quote.
      </Paragraph>

      <Heading>The data — powered by CoinGecko</Heading>
      <Paragraph>
        Prices, 24-hour moves and market caps come from the CoinGecko API. Pool reserves and volumes come from
        GeckoTerminal, CoinGecko&apos;s public on-chain API. Supply comes straight from each mint on Solana mainnet.
        Reads run on the desk&apos;s own backend — no API key ships inside this app. When a source is silent, the app
        says Not returned rather than inventing a number.
      </Paragraph>

      <Heading>The wallet check</Heading>
      <Paragraph>
        Connecting is read-only through Mobile Wallet Adapter. Before the read, the app asks for one off-chain
        signature — proof of ownership, the same flow a trading desk uses for proof of funds. Nothing is ever sent
        on-chain for this, and it costs nothing. Holdings are public token accounts, the same information a block
        explorer shows.
      </Paragraph>

      <Heading>Honest limits</Heading>
      <Paragraph>
        Issuer redemption, over-the-counter desks, centralised exchanges and other chains are out of scope. A
        permissioned fund such as BUIDL is redeemed with its issuer and is not meant to trade in a pool. Nothing in
        this app is investment advice, an offer or a solicitation.
      </Paragraph>

      <View style={{ borderTopWidth: 1, borderTopColor: brand.line, marginTop: 10, paddingTop: 14 }}>
        <Text style={{ fontSize: 12, color: brand.faint, lineHeight: 18 }}>
          Trust the Signal, published from New York. Built in December 2026 for the Solana × CoinGecko Long Tail
          hackathon, Seeker Mobile Apps track. Data provided by CoinGecko and GeckoTerminal. The web desk lives at
          longtail.trustthesignal.media.
        </Text>
      </View>
    </ScrollView>
  )
}
