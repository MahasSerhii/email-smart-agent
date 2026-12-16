import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const COPIED_MS = 2000

export const useCopyText = () => {
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setFailed(false)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), COPIED_MS)
    } catch {
      setCopied(false)
      setFailed(true)
    }
  }, [])

  return useMemo(() => ({ copied, failed, copy }), [copied, failed, copy])
}
