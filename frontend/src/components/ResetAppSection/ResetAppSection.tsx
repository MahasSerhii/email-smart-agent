'use client'

import { useCallback, useState } from 'react'

import { Button, ButtonVariant, STACK, TEXT_HEADING, TEXT_MUTED } from '@design-system'
import { MANAGER_ROW } from '@design-system/styles/manage.styles'

import { ConfirmDialog } from '@components/ConfirmDialog/ConfirmDialog'
import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useAsyncAction } from '@hooks/useAsyncAction'
import { resetApp } from '@requests/system.requests'
import { reloadApp } from '@utils/reload-app'
import { clearWelcomeDone } from '@utils/welcome-flag'

export const ResetAppSection = () => {
  const { t } = useI18n()
  const [confirming, setConfirming] = useState(false)
  const reset = useAsyncAction(
    useCallback(async () => {
      await resetApp()
      clearWelcomeDone()
      reloadApp()
    }, []),
  )
  const open = useCallback(() => setConfirming(true), [])
  const close = useCallback(() => setConfirming(false), [])

  return (
    <section className={`${MANAGER_ROW} flex-col items-stretch`} aria-label={t('reset.title')}>
      <div className={STACK}>
        <h3 className={TEXT_HEADING}>{t('reset.title')}</h3>
        <p className={TEXT_MUTED}>{t('reset.hint')}</p>
      </div>
      <ErrorNotice error={reset.error} />
      <div>
        <Button variant={ButtonVariant.Danger} onClick={open}>
          {t('reset.button')}
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title={t('reset.confirmTitle')}
        message={t('reset.confirmMessage')}
        confirmLabel={t('reset.confirm')}
        isPending={reset.isPending}
        onConfirm={reset.run}
        onClose={close}
      />
    </section>
  )
}
