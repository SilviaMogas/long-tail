import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'

import {
  ASSETS,
  exitCapacity2,
  exitCapacity5,
  fmtPct,
  fmtPer100,
  fmtUsd,
  POOLS_API,
  poolCover,
  rankedAssets,
  valueAt,
} from '../data-access/desk-core'
import { useDeskData } from '../data-access/use-desk-data'
import { brand } from './brand'

interface PoolInfo {
  dex?: string
  address?: string
  reserveUsd?: number | null
  volume24hUsd?: number | null
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: brand.line,
      }}
    >
      <Text style={{ color: brand.faint, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: brand.ink, fontSize: strong ? 16 : 14, fontWeight: strong ? '800' : '600' }}>{value}</Text>
    </View>
  )
}

export function AssetDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const config = ASSETS.find((a) => a.slug === slug)
  const { desk } = useDeskData()
  const [pools, setPools] = useState<PoolInfo[] | null>(null)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    fetch(POOLS_API(slug))
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        if (!cancelled) setPools(Array.isArray(list) ? list : [])
      })
      .catch(() => {
        if (!cancelled) setPools([])
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  if (!config) {
    return (
      <View style={{ flex: 1, backgroundColor: brand.bone, padding: 20 }}>
        <Text style={{ color: brand.ink }}>Not an asset on this desk.</Text>
      </View>
    )
  }

  const item = rankedAssets(desk).find((x) => x.config.slug === slug)
  const row = item?.row
  const value = valueAt(row?.supplyRaw, row?.decimals, row?.priceUsd)
  const noPool = row?.poolStatus === 'none'
  const reserve = noPool ? 0 : (row?.poolReserveUsd ?? null)
  const cover = poolCover(reserve, value)
  const cap2 = exitCapacity2(reserve)
  const cap5 = exitCapacity5(reserve)

  return (
    <ScrollView style={{ flex: 1, backgroundColor: brand.bone }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ fontSize: 11, letterSpacing: 2, color: brand.red, fontWeight: '700' }}>
        {(config.group === 'equity' ? 'BACKED / XSTOCKS' : config.issuer.toUpperCase()) ?? ''}
      </Text>
      <Text style={{ fontSize: 36, fontWeight: '900', color: brand.ink }}>{config.symbol}</Text>
      <Text style={{ fontSize: 14, color: brand.muted, marginBottom: 16 }}>{config.name}</Text>

      {noPool ? (
        <View style={{ borderWidth: 1, borderColor: brand.down, padding: 16, marginBottom: 16 }}>
          <Text style={{ color: brand.down, fontWeight: '800', fontSize: 16 }}>No Solana exit</Text>
          <Text style={{ color: brand.muted, marginTop: 6, lineHeight: 20 }}>
            GeckoTerminal lists no Solana pool for this token. The way out is the issuer, at the issuer&apos;s pace —
            not a DEX.
          </Text>
        </View>
      ) : (
        <View style={{ backgroundColor: brand.raised, borderWidth: 1, borderColor: brand.ink, padding: 16, marginBottom: 16 }}>
          <Text style={{ fontSize: 10, letterSpacing: 1.5, color: brand.faint, fontWeight: '600' }}>
            LARGEST EXIT BEFORE THE PRICE MOVES
          </Text>
          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 24, fontWeight: '900', color: brand.ink }}>{cap2 != null ? fmtUsd(cap2, true) : '—'}</Text>
              <Text style={{ fontSize: 11, color: brand.faint }}>inside 2% impact</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 24, fontWeight: '900', color: brand.ink }}>{cap5 != null ? fmtUsd(cap5, true) : '—'}</Text>
              <Text style={{ fontSize: 11, color: brand.faint }}>inside 5% impact</Text>
            </View>
          </View>
        </View>
      )}

      <View style={{ backgroundColor: brand.raised, borderWidth: 1, borderColor: brand.line, paddingHorizontal: 16, marginBottom: 16 }}>
        <Row label="CoinGecko price" value={fmtUsd(row?.priceUsd)} strong />
        <Row label="24h move" value={fmtPct(row?.change24h)} />
        <Row label="Issued on Solana" value={value != null ? fmtUsd(value, true) : 'Not returned'} />
        <Row label="In Solana pools, per US$100" value={noPool ? 'None — no pool' : fmtPer100(cover)} strong />
        <Row label="Pool reserve" value={noPool ? 'No Solana pool' : fmtUsd(row?.poolReserveUsd ?? null, true)} />
        <Row label="Pool volume, 24h" value={fmtUsd(row?.poolVolume24hUsd ?? null, true)} />
      </View>

      {pools && pools.length > 0 && (
        <>
          <Text style={{ fontSize: 11, letterSpacing: 2, color: brand.faint, fontWeight: '700', marginBottom: 8 }}>
            THE POOLS BEHIND THE NUMBER
          </Text>
          {pools.map((p, i) => (
            <View key={p.address ?? i} style={{ borderWidth: 1, borderColor: brand.line, backgroundColor: brand.raised, padding: 12, marginBottom: 8 }}>
              <Text style={{ fontWeight: '700', color: brand.ink }}>{p.dex ?? 'DEX pool'}</Text>
              <Text style={{ fontSize: 12, color: brand.faint, marginTop: 2 }}>
                Reserve {fmtUsd(p.reserveUsd ?? null, true)} · 24h volume {fmtUsd(p.volume24hUsd ?? null, true)}
              </Text>
            </View>
          ))}
        </>
      )}

      <Text style={{ fontSize: 11, color: brand.faint, marginTop: 14, lineHeight: 16 }}>
        Constant-product floor of the exit, not a quote. Issuer redemption, OTC desks and other chains are out of
        scope. Data: CoinGecko API and GeckoTerminal. Not investment advice.
      </Text>
    </ScrollView>
  )
}
