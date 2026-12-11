import { useCallback, useMemo, useRef, useState } from 'react'

export const useAsyncAction = <Args extends unknown[]>(
  action: (...args: Args) => Promise<void>,
) => {
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const inFlight = useRef(false)

  const run = useCallback(
    async (...args: Args) => {
      if (inFlight.current) return
      inFlight.current = true
      setIsPending(true)
      setError(null)
      try {
        await action(...args)
      } catch (caught) {
        setError(caught instanceof Error ? caught : new Error(String(caught)))
      } finally {
        inFlight.current = false
        setIsPending(false)
      }
    },
    [action],
  )

  const clearError = useCallback(() => setError(null), [])
  return useMemo(() => ({ run, isPending, error, clearError }), [run, isPending, error, clearError])
}
