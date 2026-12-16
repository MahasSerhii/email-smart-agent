import { useEffect, useState } from 'react'

const TICK_MS = 250
const MS_PER_SECOND = 1000

export const secondsUntil = (target: string | null, now: number): number =>
  target === null ? 0 : Math.max(0, Math.ceil((Date.parse(target) - now) / MS_PER_SECOND))

export const useSecondsLeft = (target: string | null, active: boolean): number => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return undefined
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(timer)
  }, [active])
  return secondsUntil(target, now)
}
