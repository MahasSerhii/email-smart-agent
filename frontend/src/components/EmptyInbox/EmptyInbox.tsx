'use client'

import { Button, STACK } from '@design-system'
import { EMPTY_STATE_STEPS } from '@design-system/styles/email.styles'

import { useI18n } from '@contexts/I18nContext'
import type { MessageKey } from '@locales'

const STEPS: MessageKey[] = ['empty.step1', 'empty.step2', 'empty.step3']

export type EmptyInboxProps = { isLoading: boolean; onLoadDemo: () => Promise<void> }

export const EmptyInbox = ({ isLoading, onLoadDemo }: EmptyInboxProps) => {
  const { t } = useI18n()
  return (
    <div className={STACK}>
      <p className="font-medium">{t('empty.title')}</p>
      <ol className={EMPTY_STATE_STEPS}>
        {STEPS.map((step) => (
          <li key={step}>{t(step)}</li>
        ))}
      </ol>
      <div>
        <Button loading={isLoading} onClick={onLoadDemo}>
          {t('empty.loadDemo')}
        </Button>
      </div>
    </div>
  )
}
