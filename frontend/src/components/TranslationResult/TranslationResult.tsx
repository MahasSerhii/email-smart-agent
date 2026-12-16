'use client'

import { Button, ButtonSize, ButtonVariant } from '@design-system'
import { TRANSLATION_NOTICE } from '@design-system/styles/email.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { useI18n } from '@contexts/I18nContext'

export type TranslationResultProps = { onShowOriginal: () => void }

export const TranslationResult = ({ onShowOriginal }: TranslationResultProps) => {
  const { t } = useI18n()
  return (
    <div className={TRANSLATION_NOTICE}>
      <span className={TEXT_MUTED}>
        {t('translate.title')} · {t('translate.masked')}
      </span>
      <Button variant={ButtonVariant.Ghost} size={ButtonSize.Sm} onClick={onShowOriginal}>
        {t('translate.original')}
      </Button>
    </div>
  )
}
