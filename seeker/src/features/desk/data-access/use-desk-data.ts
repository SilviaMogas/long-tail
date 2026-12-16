import { useCallback, useEffect, useState } from 'react'

import { DESK_API, type DeskRead } from './desk-core'

interface DeskState {
  desk: DeskRead | null
  loading: boolean
  error: string | null
  reload: () => void
}

export function useDeskData(): DeskState {
  const [desk, setDesk] = useState<DeskRead | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetch(DESK_API, { headers: { Accept: 'application/json' } })
      .then((r) => {
        if (!r.ok) throw new Error('The desk did not answer.')
        return r.json()
      })
      .then((data: DeskRead) => {
        if (cancelled) return
        if (!data || !Array.isArray(data.assets)) throw new Error('The desk read was empty.')
        setDesk(data)
        setError(null)
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'The read failed.')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [tick])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { desk, loading, error, reload }
}
