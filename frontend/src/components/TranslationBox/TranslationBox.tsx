'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import { Button, ButtonVariant, LanguagesIcon, Select, Show, STACK } from '@design-system'
import { ACTION_ROW, SECTION_TITLE } from '@design-system/styles/email.styles'
import { TRANSLATION_BOX } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { Locale } from '@constants/api.enums'
import { LOCALE_NAMES } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { useTranslation } from '@hooks/useTranslation'

const LOCALES = Object.values(Locale)

export type TranslationBoxProps = { state: ReturnType<typeof useTranslation> }

export const TranslationBox = ({ state }: TranslationBoxProps) => {
  const { t, locale } = useI18n()
  const [target, setTarget] = useState<Locale>(locale)
  const { translation, action, clear } = state
  const change = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => setTarget(event.target.value as Locale),
    [],
  )
  const translate = useCallback(() => action.run(target), [action, target])

  return (
    <section className={STACK}>
      <h4 className={SECTION_TITLE}>{t('translate.title')}</h4>
      <div className={ACTION_ROW}>
        <Select aria-label={t('translate.language')} value={target} onChange={change}>
          {LOCALES.map((value) => (
            <option key={value} value={value}>
              {LOCALE_NAMES[value]}
            </option>
          ))}
        </Select>
        <Button variant={ButtonVariant.Outline} loading={action.isPending} onClick={translate}>
          <LanguagesIcon className="size-4" />
          {t('translate.run')}
        </Button>
        <Show when={translation}>
          <Button variant={ButtonVariant.Ghost} onClick={clear}>
            {t('translate.hide')}
          </Button>
        </Show>
      </div>
      <Show when={translation}>
        {(current) => (
          <div className={TRANSLATION_BOX}>
            <strong>{current.subject}</strong>
            <p className="whitespace-pre-wrap break-words">{current.body}</p>
            <p className={TEXT_MUTED}>{t('translate.masked')}</p>
          </div>
        )}
      </Show>
    </section>
  )
}
