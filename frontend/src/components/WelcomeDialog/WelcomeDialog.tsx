'use client'

import {
  Button,
  ButtonVariant,
  Card,
  CardVariant,
  Modal,
  ModalSize,
  TEXT_HEADING,
  TEXT_MUTED,
} from '@design-system'
import { WELCOME_GRID, WELCOME_OPTION } from '@design-system/styles/welcome.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'

export type WelcomeDialogProps = {
  open: boolean
  isLoading: boolean
  error: Error | null
  onLoadDemo: () => Promise<void>
  onStartEmpty: () => void
}

export const WelcomeDialog = ({
  open,
  isLoading,
  error,
  onLoadDemo,
  onStartEmpty,
}: WelcomeDialogProps) => {
  const { t } = useI18n()
  return (
    <Modal
      open={open}
      title={t('welcome.title')}
      closeLabel={t('confirm.close')}
      size={ModalSize.Lg}
      onClose={onStartEmpty}
    >
      <p className={TEXT_MUTED}>{t('welcome.intro')}</p>
      <div className={WELCOME_GRID}>
        <Card variant={CardVariant.Outline} className={WELCOME_OPTION}>
          <div className="flex flex-col gap-2">
            <h3 className={TEXT_HEADING}>{t('welcome.demo.title')}</h3>
            <p className={TEXT_MUTED}>{t('welcome.demo.body')}</p>
          </div>
          <Button loading={isLoading} onClick={onLoadDemo}>
            {t('welcome.demo.button')}
          </Button>
        </Card>
        <Card variant={CardVariant.Outline} className={WELCOME_OPTION}>
          <div className="flex flex-col gap-2">
            <h3 className={TEXT_HEADING}>{t('welcome.scratch.title')}</h3>
            <p className={TEXT_MUTED}>{t('welcome.scratch.body')}</p>
          </div>
          <Button variant={ButtonVariant.Secondary} disabled={isLoading} onClick={onStartEmpty}>
            {t('welcome.scratch.button')}
          </Button>
        </Card>
      </div>
      <ErrorNotice error={error} />
    </Modal>
  )
}
