import { daysAgo, isPeriodValid, toDateInput } from '@utils/date-range'

describe('toDateInput', () => {
  it('formats a local date as YYYY-MM-DD with zero padding', () => {
    expect(toDateInput(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(toDateInput(new Date(2026, 11, 31))).toBe('2026-12-31')
  })
})

describe('daysAgo', () => {
  it('goes back the given number of days from a date', () => {
    const noon = new Date(2026, 11, 10, 12)
    expect(toDateInput(daysAgo(7, noon))).toBe('2026-12-03')
  })
})

describe('isPeriodValid', () => {
  it('accepts open ends and a start that is not after the end', () => {
    expect(isPeriodValid('', '')).toBe(true)
    expect(isPeriodValid('2026-12-01', '')).toBe(true)
    expect(isPeriodValid('', '2026-12-01')).toBe(true)
    expect(isPeriodValid('2026-12-01', '2026-12-01')).toBe(true)
  })

  it('rejects a start after the end', () => {
    expect(isPeriodValid('2026-12-02', '2026-12-01')).toBe(false)
  })
})
