// Read which desk assets a wallet holds, straight from a public Solana RPC.
// Read-only: nothing is signed for this, ever.

import { ASSETS } from './desk-core'

const RPC = 'https://solana-rpc.publicnode.com'

export interface Holding {
  mint: string
  amount: number
}

async function rpcCall(method: string, params: unknown[]): Promise<unknown> {
  const res = await fetch(RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
  if (!res.ok) throw new Error('The Solana RPC did not answer.')
  const data = await res.json()
  if (data.error) throw new Error(data.error.message ?? 'The Solana RPC refused the read.')
  return data.result
}

/** Token accounts of `owner` matching the desk mints, as ui amounts per mint. */
export async function readDeskHoldings(owner: string): Promise<Map<string, number>> {
  const out = new Map<string, number>()
  const mints = new Map(ASSETS.map((a) => [a.mint, a.slug]))

  // One scan of the owner's token accounts filtered by the Tokenkeg program,
  // then keep only desk mints. Same approach as the web desk.
  const result = (await rpcCall('getTokenAccountsByOwner', [
    owner,
    { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
    { encoding: 'jsonParsed' },
  ])) as { value?: Array<{ account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null } } } } } }> }

  for (const entry of result?.value ?? []) {
    const info = entry?.account?.data?.parsed?.info
    if (!info || !mints.has(info.mint)) continue
    const amount = info.tokenAmount?.uiAmount ?? 0
    if (amount > 0) out.set(info.mint, (out.get(info.mint) ?? 0) + amount)
  }

  // Token-2022 mints (BUIDL is one) live under a different program.
  try {
    const result22 = (await rpcCall('getTokenAccountsByOwner', [
      owner,
      { programId: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb' },
      { encoding: 'jsonParsed' },
    ])) as { value?: Array<{ account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null } } } } } }> }
    for (const entry of result22?.value ?? []) {
      const info = entry?.account?.data?.parsed?.info
      if (!info || !mints.has(info.mint)) continue
      const amount = info.tokenAmount?.uiAmount ?? 0
      if (amount > 0) out.set(info.mint, (out.get(info.mint) ?? 0) + amount)
    }
  } catch {
    // If the second scan fails, the first one still stands.
  }

  return out
}
