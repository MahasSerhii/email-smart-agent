import { Locale } from '@constants/api.enums'
import { formatDateTime, formatSender, truncate } from '@utils/email-format'

describe('truncate', () => {
  it('keeps short text and flattens whitespace', () => {
    expect(truncate('a   b\nc', 20)).toBe('a b c')
  })

  it('cuts long text with an ellipsis within the limit', () => {
    const result = truncate('abcdefghij', 5)
    expect(result).toBe('abcd…')
    expect(result.length).toBe(5)
  })
})

describe('formatSender', () => {
  it('prefers the display name', () => {
    expect(formatSender('Jana Nováková <jana@example.cz>')).toBe('Jana Nováková')
    expect(formatSender('"Jana" <jana@example.cz>')).toBe('Jana')
  })

  it('falls back to the address', () => {
    expect(formatSender('<jana@example.cz>')).toBe('jana@example.cz')
    expect(formatSender('jana@example.cz')).toBe('jana@example.cz')
  })
})

describe('formatDateTime', () => {
  it('formats a valid date for the locale', () => {
    expect(formatDateTime('2026-12-10T08:30:00Z', Locale.En)).toContain('2026')
  })

  it('returns the input when it is not a date', () => {
    expect(formatDateTime('not a date', Locale.En)).toBe('not a date')
  })
})
