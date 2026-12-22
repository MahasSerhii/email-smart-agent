'use client'

import { useCallback } from 'react'

import { Locale } from '@constants/api.enums'
import { DropdownMenu, GlobeIcon } from '@design-system'

import { LOCALE_LABELS, LOCALE_NAMES } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'

const OPTIONS = Object.values(Locale).map((locale) => ({
  value: locale,
  label: LOCALE_NAMES[locale],
  badge: LOCALE_LABELS[locale],
}))

export const LanguageSwitch = () => {
  const { locale, setLocale, t } = useI18n()
  const change = useCallback((value: string) => setLocale(value as Locale), [setLocale])
  return (
    <DropdownMenu
      label={t('language.label')}
      title={t('language.hint')}
      value={locale}
      options={OPTIONS}
      onChange={change}
      icon={<GlobeIcon className="size-4" />}
    />
  )
}
