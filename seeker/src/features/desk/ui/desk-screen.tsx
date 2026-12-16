import { Link } from 'expo-router'
import type React from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'

import { equityCoverPer100, fmtPct, fmtPer100, fmtUsd, rankedAssets, type RankedAsset } from '../data-access/desk-core'
import { useDeskData } from '../data-access/use-desk-data'
import { brand } from './brand'

function AssetRow({ item }: { item: RankedAsset }) {
  const ch = item.row?.change24h
  const chColor = ch == null ? brand.faint : ch >= 0 ? brand.up : brand.down
  return (
    <Link asChild href={{ pathname: '/asset/[slug]', params: { slug: item.config.slug } }}>
      <Pressable
        style={{
          backgroundColor: brand.raised,
          borderWidth: 1,
          borderColor: brand.line,
          padding: 14,
          marginBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: brand.ink }}>{item.config.symbol}</Text>
          <Text style={{ fontSize: 12, color: brand.faint }} numberOfLines={1}>
            {item.config.name} · {item.config.issuer}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          {item.noPool ? (
            <Text style={{ fontSize: 13, fontWeight: '700', color: brand.down }}>No Solana pool</Text>
          ) : (
            <>
              <Text style={{ fontSize: 15, fontWeight: '700', color: brand.ink }}>
                {item.cap5 != null ? fmtUsd(item.cap5, true) : 'Not returned'}
              </Text>
              <Text style={{ fontSize: 11, color: brand.faint }}>exit inside 5%</Text>
            </>
          )}
          <Text style={{ fontSize: 12, color: chColor, marginTop: 2 }}>{fmtPct(ch)}</Text>
        </View>
      </Pressable>
    </Link>
  )
}

export function DeskScreen() {
  const { desk, loading, error, reload } = useDeskData()
  const rows = rankedAssets(desk)
  const per100 = equityCoverPer100(desk)

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: brand.bone }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={loading && !!desk} onRefresh={reload} tintColor={brand.ink} />}
    >
      <Text style={{ fontSize: 11, letterSpacing: 2, color: brand.red, fontWeight: '700', marginBottom: 4 }}>
        TRUST THE SIGNAL · SOLANA DESK
      </Text>
      <Text style={{ fontSize: 34, fontWeight: '900', color: brand.ink, lineHeight: 38 }}>Can you get out?</Text>
      <Text style={{ fontSize: 15, color: brand.muted, marginTop: 6, marginBottom: 18 }}>
        The exit test for tokenised assets on Solana: before you buy, check whether you could sell.
      </Text>

      {loading && !desk ? (
        <View style={{ paddingVertical: 60, alignItems: 'center' }}>
          <ActivityIndicator color={brand.ink} size="large" />
          <Text style={{ color: brand.faint, marginTop: 12 }}>Reading CoinGecko and Solana.</Text>
        </View>
      ) : error && !desk ? (
        <View style={{ padding: 16, borderWidth: 1, borderColor: brand.down }}>
          <Text style={{ color: brand.down, fontWeight: '600' }}>This read did not finish.</Text>
          <Text style={{ color: brand.muted, marginTop: 4 }}>{error} Pull down to try again.</Text>
        </View>
      ) : (
        <>
          <View style={{ backgroundColor: brand.raised, borderWidth: 1, borderColor: brand.ink, padding: 18, marginBottom: 20 }}>
            <Text style={{ fontSize: 10, letterSpacing: 1.5, color: brand.faint, fontWeight: '600' }}>
              LIVE FROM SOLANA MAINNET AND COINGECKO
            </Text>
            <Text style={{ fontSize: 52, fontWeight: '900', color: brand.ink, marginVertical: 6 }}>
              {per100 != null ? fmtPer100(per100 / 100).replace(' per US$100', '') : '—'}
            </Text>
            <Text style={{ fontSize: 14, color: brand.muted, lineHeight: 20 }}>
              of every <Text style={{ fontWeight: '800' }}>US$100</Text> of tokenised stocks issued on Solana sits in a
              Solana pool you could sell into.
            </Text>
          </View>

          <Text style={{ fontSize: 11, letterSpacing: 2, color: brand.faint, fontWeight: '700', marginBottom: 8 }}>
            THE TWO PER CENT READ · SHALLOWEST EXIT FIRST
          </Text>
          {rows.map((item) => (
            <AssetRow key={item.config.slug} item={item} />
          ))}

          <Text style={{ fontSize: 11, color: brand.faint, marginTop: 14, lineHeight: 16 }}>
            Constant-product pool maths on aggregated Solana pool reserves, before fees and routing. The arithmetic
            floor of the exit — not a quote, and not investment advice. Data: CoinGecko API, GeckoTerminal, Solana
            mainnet.
          </Text>
        </>
      )}
    </ScrollView>
  )
}
