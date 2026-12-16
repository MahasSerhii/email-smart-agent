import { useCallback, useEffect, useMemo, useState } from 'react'

import { toError } from '@utils/to-error'

export const useRefreshable = <Data>(
  load: (signal?: AbortSignal) => Promise<Data>,
  initial: Data,
) => {
  const [data, setData] = useState<Data>(initial)
  const [error, setError] = useState<Error | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  const refreshWith = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const loaded = await load(signal)
        if (signal?.aborted) return
        setData(loaded)
        setError(null)
      } catch (caught) {
        if (signal?.aborted) return
        setError(toError(caught))
      }
      setIsLoaded(true)
    },
    [load],
  )

  useEffect(() => {
    const controller = new AbortController()
    void refreshWith(controller.signal)
    return () => controller.abort()
  }, [refreshWith])

  const refresh = useCallback(() => refreshWith(), [refreshWith])
  return useMemo(() => ({ data, error, isLoaded, refresh }), [data, error, isLoaded, refresh])
}
