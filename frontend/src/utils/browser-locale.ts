import { Locale } from '@constants/api.enums'

const LOCALES: readonly string[] = Object.values(Locale)

const isLocale = (value: string): value is Locale => LOCALES.includes(value)

export const detectBrowserLocale = (languages: readonly string[]): Locale | null => {
  for (const tag of languages) {
    const primary = tag.trim().toLowerCase().split(/[-_]/)[0] ?? ''
    if (isLocale(primary)) return primary
  }
  return null
}

export const readBrowserLanguages = (): readonly string[] =>
  typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language])
