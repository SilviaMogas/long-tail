// Read which desk assets a wallet holds, through the desk's own backend.
// Read-only: nothing is signed for this, ever — the same information a
// block explorer shows.

const WALLET_API = (owner: string) => `https://longtail.trustthesignal.media/api/wallet/${owner}`

export interface Holding {
  mint: string
  amount: number
}

/** Token accounts of `owner` matching the desk mints, as ui amounts per mint.
 * Reads through the desk's own backend: the public browser RPC blocks
 * token-account scans, the server read does not. */
export async function readDeskHoldings(owner: string): Promise<Map<string, number>> {
  const out = new Map<string, number>()
  const res = await fetch(WALLET_API(owner), { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('The desk wallet read did not answer.')
  const data = await res.json()
  if (data.error) throw new Error(data.error)
  for (const [mint, amount] of Object.entries(data.holdings ?? {})) {
    if (typeof amount === 'number' && amount > 0) out.set(mint, amount)
  }
  return out
}
