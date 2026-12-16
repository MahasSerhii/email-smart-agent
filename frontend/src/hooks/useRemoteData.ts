import { useEffect, useState } from 'react'

import { toError } from '@utils/to-error'

export interface RemoteData<T> {
  data: T | null
  loading: boolean
  error: Error | null
}

const IDLE = { data: null, loading: false, error: null }

export const useRemoteData = <T>(
  load: (signal: AbortSignal) => Promise<T>,
  enabled: boolean,
  reloadKey = 0,
): RemoteData<T> => {
  const [state, setState] = useState<RemoteData<T>>(IDLE)

  useEffect(() => {
    if (!enabled) return undefined
    const controller = new AbortController()
    setState((current) => ({ ...current, loading: true, error: null }))
    load(controller.signal)
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        setState({ data: null, loading: false, error: toError(caught) })
      })
    return () => controller.abort()
  }, [load, enabled, reloadKey])

  return state
}
