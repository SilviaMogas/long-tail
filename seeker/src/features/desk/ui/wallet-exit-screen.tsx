import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useEffect, useState } from 'react'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'

import { ASSETS, exitVerdict, fmtUsd, rankedAssets } from '../data-access/desk-core'
import { useDeskData } from '../data-access/use-desk-data'
import { readDeskHoldings } from '../data-access/wallet-holdings'
import { brand } from './brand'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { executeWalletSignMessage } from '@/features/wallet/util/execute-wallet-sign-message'
import { Pressable } from 'react-native'

const VERDICT_STYLE = {
  out: { color: brand.up, label: 'You can get out' },
  move: { color: brand.down, label: 'You would move the price' },
  'no-exit': { color: brand.down, label: 'No Solana exit' },
  unread: { color: brand.faint, label: 'Not returned' },
} as const

export function WalletExitScreen() {
  const wallet = useMobileWallet()
  const { account, connect } = wallet
  const { desk } = useDeskData()
  const [holdings, setHoldings] = useState<Map<string, number> | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [verified, setVerified] = useState(false)
  const [signing, setSigning] = useState(false)

  const address = account?.address?.toString()
  useEffect(() => {
    setVerified(false)
  }, [address])

  const proveOwnership = async () => {
    setSigning(true)
    setError(null)
    try {
      await executeWalletSignMessage({
        text: 'Trust the Signal exit test: prove ownership of this wallet. Nothing is sent on-chain and this signature costs nothing. ' + new Date().toISOString(),
        signMessages: wallet.signMessages,
      })
      setVerified(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The signature was declined.')
    }
    setSigning(false)
  }

  useEffect(() => {
    if (!address || !verified) {
      if (!address) setHoldings(null)
      return
    }
    let cancelled = false
    setReading(true)
    setError(null)
    readDeskHoldings(address)
      .then((map) => {
        if (!cancelled) {
          setHoldings(map)
          setReading(false)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'The wallet read failed.')
          setReading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [address, verified])

  return (
    <ScrollView style={{ flex: 1, backgroundColor: brand.bone }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ fontSize: 11, letterSpacing: 2, color: brand.red, fontWeight: '700', marginBottom: 4 }}>
        CHECK MY WALLET
      </Text>
      <Text style={{ fontSize: 28, fontWeight: '900', color: brand.ink, lineHeight: 34 }}>Your positions, tested.</Text>
      <Text style={{ fontSize: 14, color: brand.muted, marginTop: 6, marginBottom: 18, lineHeight: 20 }}>
        Connect read-only through Mobile Wallet Adapter. Nothing is signed. For every tokenised asset the wallet
        holds, one verdict.
      </Text>

      {!account ? (
        <View style={{ alignItems: 'center', paddingVertical: 30 }}>
          <WalletUiConnectButton connect={connect} size="lg">
            Connect Wallet
          </WalletUiConnectButton>
          <Text style={{ fontSize: 12, color: brand.faint, marginTop: 14, textAlign: 'center', maxWidth: 280 }}>
            The desk never sees a signature for this. It reads public token accounts, the same as typing an address
            into a block explorer.
          </Text>
        </View>
      ) : (
        <>
          <Text style={{ fontSize: 12, color: brand.faint, marginBottom: 12 }}>
            Connected: {address?.slice(0, 6)}…{address?.slice(-4)}
          </Text>
          {!verified ? (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Pressable
                onPress={proveOwnership}
                disabled={signing}
                style={{ backgroundColor: brand.ink, paddingVertical: 14, paddingHorizontal: 28, opacity: signing ? 0.6 : 1 }}
              >
                <Text style={{ color: brand.bone, fontWeight: '800', fontSize: 15, letterSpacing: 1 }}>
                  {signing ? 'WAITING FOR THE WALLET…' : 'SIGN TO PROVE OWNERSHIP'}
                </Text>
              </Pressable>
              <Text style={{ fontSize: 12, color: brand.faint, marginTop: 12, textAlign: 'center', maxWidth: 300, lineHeight: 17 }}>
                One signature, off-chain, costing nothing. It proves the wallet is yours before the desk reads it —
                the same flow a trading desk uses for proof of funds.
              </Text>
              {error ? <Text style={{ color: brand.down, marginTop: 10, fontSize: 13 }}>{error}</Text> : null}
            </View>
          ) : reading ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator color={brand.ink} />
              <Text style={{ color: brand.faint, marginTop: 10 }}>Reading the wallet on Solana mainnet.</Text>
            </View>
          ) : error ? (
            <View style={{ padding: 14, borderWidth: 1, borderColor: brand.down }}>
              <Text style={{ color: brand.down }}>{error} Disconnect and reconnect to try again.</Text>
            </View>
          ) : holdings ? (
            <>
              {(() => {
                const rows = rankedAssets(desk)
                const held = ASSETS.filter((a) => (holdings.get(a.mint) ?? 0) > 0)
                if (!held.length) {
                  return (
                    <View style={{ padding: 16, borderWidth: 1, borderColor: brand.line, backgroundColor: brand.raised }}>
                      <Text style={{ color: brand.muted, lineHeight: 20 }}>
                        This wallet holds none of the thirteen tokenised assets on the desk. Connect another wallet,
                        or test a position size on the web desk.
                      </Text>
                    </View>
                  )
                }
                return held.map((a) => {
                  const units = holdings.get(a.mint) ?? 0
                  const item = rows.find((x) => x.config.slug === a.slug)
                  const price = item?.row?.priceUsd
                  const usd = price != null ? units * price : null
                  const verdict = usd != null ? exitVerdict(usd, item?.row) : { band: 'unread' as const, text: 'The price was not returned on this read.' }
                  const style = VERDICT_STYLE[verdict.band]
                  return (
                    <View key={a.slug} style={{ borderWidth: 1, borderColor: brand.line, backgroundColor: brand.raised, padding: 14, marginBottom: 10 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontSize: 17, fontWeight: '800', color: brand.ink }}>{a.symbol}</Text>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: brand.ink }}>
                          {usd != null ? fmtUsd(usd) : `${units.toLocaleString('en-GB')} units`}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: style.color, marginTop: 6 }}>{style.label}</Text>
                      <Text style={{ fontSize: 12, color: brand.faint, marginTop: 2, lineHeight: 17 }}>{verdict.text}</Text>
                    </View>
                  )
                })
              })()}
              <Text style={{ fontSize: 11, color: brand.faint, marginTop: 10, lineHeight: 16 }}>
                Verdicts compare the dollar value of each holding against every Solana pool reserve for that token.
                Not a quote, not investment advice.
              </Text>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  )
}
