'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { createTranslator, type Translator } from '@locales'
import { Locale } from '@constants/api.enums'

import { LOCALE_STORAGE_KEY } from '@constants/app.constants'
import { detectBrowserLocale, readBrowserLanguages } from '@utils/browser-locale'

interface I18nValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: Translator
}

const I18nContext = createContext<I18nValue | null>(null)

const isLocale = (value: string | null): value is Locale =>
  Object.values(Locale).some((locale) => locale === value)

const readStoredLocale = (): Locale | null => {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    return isLocale(stored) ? stored : null
  } catch {
    return null
  }
}

export const I18nProvider = ({
  children,
  initialLocale = Locale.En,
}: {
  children: ReactNode
  initialLocale?: Locale
}) => {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)

  useEffect(() => {
    const initial = readStoredLocale() ?? detectBrowserLocale(readBrowserLanguages())
    if (initial) setLocaleState(initial)
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next)
    } catch {
      setLocaleState(next)
    }
  }, [])

  const value = useMemo<I18nValue>(
    () => ({ locale, setLocale, t: createTranslator(locale) }),
    [locale, setLocale],
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export const useI18n = (): I18nValue => {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider')
  return value
}
