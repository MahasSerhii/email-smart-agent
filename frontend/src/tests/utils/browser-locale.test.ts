import { Locale } from '@constants/api.enums'

import { detectBrowserLocale } from '@utils/browser-locale'

describe('detectBrowserLocale', () => {
  it('maps a regional tag to the supported locale', () => {
    expect(detectBrowserLocale(['cs-CZ'])).toBe(Locale.Cs)
    expect(detectBrowserLocale(['uk-UA'])).toBe(Locale.Uk)
    expect(detectBrowserLocale(['de_AT'])).toBe(Locale.De)
  })

  it('takes the first supported language in preference order', () => {
    expect(detectBrowserLocale(['fr-FR', 'de-DE', 'en-US'])).toBe(Locale.De)
  })

  it('ignores case and surrounding spaces', () => {
    expect(detectBrowserLocale([' UK-ua '])).toBe(Locale.Uk)
  })

  it('does not treat unsupported languages as a match', () => {
    expect(detectBrowserLocale(['ru-RU', 'pl', ''])).toBeNull()
  })

  it('returns null for an empty list', () => {
    expect(detectBrowserLocale([])).toBeNull()
  })
})
