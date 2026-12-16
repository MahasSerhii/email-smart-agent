import { useEffect, useRef } from 'react'

export const useInterval = (callback: () => void, delayMs: number, enabled: boolean): void => {
  const saved = useRef(callback)
  useEffect(() => {
    saved.current = callback
  }, [callback])
  useEffect(() => {
    if (!enabled) return undefined
    const timer = setInterval(() => saved.current(), delayMs)
    return () => clearInterval(timer)
  }, [delayMs, enabled])
}
