import { act, render, screen } from '@testing-library/react'

import { Locale } from '@constants/api.enums'

import { LOCALE_STORAGE_KEY } from '@constants/app.constants'
import { I18nProvider, useI18n } from '@contexts/I18nContext'

const Probe = () => {
  const { locale, setLocale } = useI18n()
  return (
    <button type="button" onClick={() => setLocale(Locale.De)}>
      {locale}
    </button>
  )
}

const setLanguages = (languages: string[]) =>
  Object.defineProperty(window.navigator, 'languages', { value: languages, configurable: true })

describe('I18nProvider', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.lang = 'en'
    setLanguages(['en-US'])
  })

  it('uses the browser language on the first visit', () => {
    setLanguages(['cs-CZ'])
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    )
    expect(screen.getByRole('button').textContent).toBe(Locale.Cs)
    expect(document.documentElement.lang).toBe(Locale.Cs)
  })

  it('prefers the stored choice over the browser language', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, Locale.Uk)
    setLanguages(['de-DE'])
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    )
    expect(screen.getByRole('button').textContent).toBe(Locale.Uk)
    expect(document.documentElement.lang).toBe(Locale.Uk)
  })

  it('stays English for an unsupported browser language', () => {
    setLanguages(['fr-FR'])
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    )
    expect(screen.getByRole('button').textContent).toBe(Locale.En)
    expect(document.documentElement.lang).toBe(Locale.En)
  })

  it('updates the document language and storage when the user switches', () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    )
    act(() => screen.getByRole('button').click())
    expect(document.documentElement.lang).toBe(Locale.De)
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe(Locale.De)
  })

  it('does not store a detected language until the user chooses one', () => {
    setLanguages(['cs-CZ'])
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    )
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull()
  })
})
