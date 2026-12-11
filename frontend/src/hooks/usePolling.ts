import { useEffect, useRef } from 'react'

export const usePolling = (
  callback: () => Promise<void> | void,
  active: boolean,
  intervalMs: number,
): void => {
  const latest = useRef(callback)

  useEffect(() => {
    latest.current = callback
  }, [callback])

  useEffect(() => {
    if (!active) return undefined
    const timer = window.setInterval(() => void latest.current(), intervalMs)
    return () => window.clearInterval(timer)
  }, [active, intervalMs])
}
