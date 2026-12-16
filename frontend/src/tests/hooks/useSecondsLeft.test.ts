import { secondsUntil } from '@hooks/useSecondsLeft'

describe('secondsUntil', () => {
  const now = Date.parse('2026-12-13T10:00:00Z')

  it('rounds up so the last second still shows 1', () => {
    expect(secondsUntil('2026-12-13T10:00:04.200Z', now)).toBe(5)
    expect(secondsUntil('2026-12-13T10:00:01Z', now)).toBe(1)
  })

  it('never goes below zero and handles a missing time', () => {
    expect(secondsUntil('2026-12-13T09:59:00Z', now)).toBe(0)
    expect(secondsUntil(null, now)).toBe(0)
  })
})
