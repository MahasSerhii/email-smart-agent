import { useCallback, useMemo, useState } from 'react'

export const useConfirmDelete = (run: (id: string) => Promise<void>) => {
  const [targetId, setTargetId] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  const request = useCallback((id: string) => setTargetId(id), [])
  const ask = useCallback((id: string) => () => setTargetId(id), [])
  const close = useCallback(() => setTargetId(null), [])
  const confirm = useCallback(async () => {
    if (targetId === null) return
    setIsPending(true)
    try {
      await run(targetId)
    } finally {
      setIsPending(false)
      setTargetId(null)
    }
  }, [run, targetId])

  return useMemo(
    () => ({ isOpen: targetId !== null, targetId, isPending, request, ask, close, confirm }),
    [targetId, isPending, request, ask, close, confirm],
  )
}
