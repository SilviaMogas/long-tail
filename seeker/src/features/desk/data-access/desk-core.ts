// The exit test, ported from the desk's public/static/core.js.
// Same maths, same honest limits: constant-product floor, not a quote.

export const DESK_API = 'https://longtail.trustthesignal.media/api/desk'
export const POOLS_API = (slug: string) => `https://longtail.trustthesignal.media/api/pools/${slug}`

export interface DeskAssetConfig {
  slug: string
  symbol: string
  name: string
  issuer: string
  group: 'treasury' | 'equity' | 'stablecoin'
  mint: string
}

export const ASSETS: DeskAssetConfig[] = [
  { slug: 'buidl', symbol: 'BUIDL', name: 'BlackRock USD Institutional Digital Liquidity Fund', issuer: 'BlackRock', group: 'treasury', mint: 'GyWgeqpy5GueU2YbkE8xqUeVEokCMMCEeUrfbtMw6phr' },
  { slug: 'usdy', symbol: 'USDY', name: 'Ondo US Dollar Yield', issuer: 'Ondo', group: 'treasury', mint: 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6' },
  { slug: 'ousg', symbol: 'OUSG', name: 'Ondo Short-Term US Government Treasuries', issuer: 'Ondo', group: 'treasury', mint: 'i7u4r16TcsJTgq1kAG8opmVZyVnAKBwLKu6ZPMwzxNc' },
  { slug: 'spyx', symbol: 'SPYx', name: 'SP500 xStock', issuer: 'Backed', group: 'equity', mint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W' },
  { slug: 'qqqx', symbol: 'QQQx', name: 'Nasdaq xStock', issuer: 'Backed', group: 'equity', mint: 'Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ' },
  { slug: 'nvdax', symbol: 'NVDAx', name: 'NVIDIA xStock', issuer: 'Backed', group: 'equity', mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh' },
  { slug: 'tslax', symbol: 'TSLAx', name: 'Tesla xStock', issuer: 'Backed', group: 'equity', mint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB' },
  { slug: 'aaplx', symbol: 'AAPLx', name: 'Apple xStock', issuer: 'Backed', group: 'equity', mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp' },
  { slug: 'msftx', symbol: 'MSFTx', name: 'Microsoft xStock', issuer: 'Backed', group: 'equity', mint: 'XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX' },
  { slug: 'googlx', symbol: 'GOOGLx', name: 'Alphabet xStock', issuer: 'Backed', group: 'equity', mint: 'XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN' },
  { slug: 'usdc', symbol: 'USDC', name: 'USD Coin', issuer: 'Circle', group: 'stablecoin', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' },
  { slug: 'usdt', symbol: 'USDT', name: 'Tether USD', issuer: 'Tether', group: 'stablecoin', mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB' },
  { slug: 'pyusd', symbol: 'PYUSD', name: 'PayPal USD', issuer: 'PayPal', group: 'stablecoin', mint: '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo' },
]

export interface DeskRow {
  slug: string
  priceUsd: number | null
  change24h: number | null
  change7d: number | null
  globalMarketCap: number | null
  poolPriceUsd: number | null
  poolReserveUsd: number | null
  poolVolume24hUsd: number | null
  poolStatus: 'ok' | 'none' | 'unread'
  supplyRaw: string | null
  decimals: number | null
}

export interface DeskRead {
  fetchedAt: string
  assets: DeskRow[]
}

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

export function toUnits(raw: string | null | undefined, decimals: number | null | undefined): number | null {
  if (raw == null || decimals == null) return null
  const n = Number(raw)
  if (!Number.isFinite(n)) return null
  return n / 10 ** decimals
}

export function valueAt(raw: string | null | undefined, decimals: number | null | undefined, price: number | null | undefined): number | null {
  const units = toUnits(raw, decimals)
  return units != null && isNum(price) ? units * price : null
}

/** Pool reserve as a share of the derived Solana value. */
export function poolCover(reserveUsd: number | null, valueUsd: number | null): number | null {
  return isNum(reserveUsd) && isNum(valueUsd) && valueUsd > 0 && reserveUsd >= 0 ? reserveUsd / valueUsd : null
}

/**
 * Largest sale that keeps the constant-product price move inside the given band.
 * Quote side assumed to hold half of total pool liquidity. The arithmetic floor
 * of the exit — before fees, routing and concentrated liquidity. Not a quote.
 */
export function exitCapacityUsd(reserveUsd: number | null, impact: number): number | null {
  if (!isNum(reserveUsd) || reserveUsd <= 0) return null
  const quoteSide = reserveUsd / 2
  return quoteSide * (1 / Math.sqrt(1 - impact) - 1)
}

export function exitCapacity2(reserveUsd: number | null): number | null {
  return exitCapacityUsd(reserveUsd, 0.02)
}

export function exitCapacity5(reserveUsd: number | null): number | null {
  return exitCapacityUsd(reserveUsd, 0.05)
}

export function fmtUsd(a: number | null | undefined, compact = false): string {
  if (!isNum(a)) return 'Not returned'
  if (compact && Math.abs(a) >= 1e6) {
    const v = a >= 1e9 ? a / 1e9 : a / 1e6
    const suffix = a >= 1e9 ? 'bn' : 'm'
    return 'US$' + new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + suffix
  }
  if (compact && Math.abs(a) >= 1e3) {
    return 'US$' + new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(a / 1e3) + 'k'
  }
  return 'US$' + new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(a)
}

export function fmtPct(a: number | null | undefined): string {
  if (!isNum(a)) return 'Not returned'
  return (a >= 0 ? '+' : '') + a.toFixed(2) + '%'
}

export function fmtPer100(cover: number | null): string {
  if (!isNum(cover)) return 'Not returned'
  const d = cover * 100
  if (d > 0 && d < 0.01) return 'Under US$0.01'
  return 'US$' + new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(d)
}

export type Verdict = 'out' | 'move' | 'no-exit' | 'unread'

/** The three-verdict answer, same bands as the desk's sizeCheck. */
export function exitVerdict(positionUsd: number, row: DeskRow | undefined): { band: Verdict; text: string } {
  if (!row || row.poolStatus === 'none') {
    return { band: 'no-exit', text: 'No Solana exit — there is no pool here at all. The way out is the issuer, not a DEX.' }
  }
  const reserve = row.poolReserveUsd
  if (!isNum(reserve) || reserve <= 0) return { band: 'unread', text: 'Pool reserve was not returned on this read.' }
  const share = positionUsd / reserve
  if (share >= 0.05) return { band: 'move', text: 'You would move the price — the position is a large share of every Solana pool put together.' }
  return { band: 'out', text: 'You can get out — the position is small next to the pools.' }
}

export interface RankedAsset {
  config: DeskAssetConfig
  row: DeskRow | undefined
  value: number | null
  cover: number | null
  cap5: number | null
  noPool: boolean
}

/** Per-asset rows ranked shallowest exit first — the desk's core ordering. */
export function rankedAssets(desk: DeskRead | null): RankedAsset[] {
  const bySlug = new Map((desk?.assets ?? []).map((r) => [r.slug, r]))
  return ASSETS.map((config) => {
    const row = bySlug.get(config.slug)
    const value = valueAt(row?.supplyRaw, row?.decimals, row?.priceUsd)
    const noPool = row?.poolStatus === 'none'
    const reserve = noPool ? 0 : isNum(row?.poolReserveUsd) ? row!.poolReserveUsd! : null
    return {
      config,
      row,
      value,
      cover: poolCover(reserve, value),
      cap5: exitCapacity5(reserve),
      noPool,
    }
  })
    .filter((x) => x.value != null && x.value > 0)
    .sort((a, b) => (a.cap5 ?? 0) - (b.cap5 ?? 0))
}

/** The headline figure: pool dollars per US$100 of tokenised equities in issue. */
export function equityCoverPer100(desk: DeskRead | null): number | null {
  const rows = rankedAssets(desk).filter((x) => x.config.group === 'equity')
  if (!rows.length) return null
  const value = rows.reduce((s, x) => s + (x.value ?? 0), 0)
  const reserve = rows.reduce((s, x) => s + (x.noPool ? 0 : (x.row?.poolReserveUsd ?? 0)), 0)
  const cover = poolCover(reserve, value)
  return cover == null ? null : cover * 100
}
