'use client'

import { Button, Modal, ModalSize, STACK, TEXT_BODY } from '@design-system'
import {
  GUIDE_FOOTER,
  GUIDE_STEP,
  GUIDE_STEP_BODY,
  GUIDE_STEP_NUMBER,
  GUIDE_STEP_TITLE,
} from '@design-system/styles/guide.styles'

import { useI18n } from '@contexts/I18nContext'
import { GUIDE_STEPS } from '@app-types/guide.types'

import { GmailGuide } from './GmailGuide'

export type GuideDialogProps = {
  open: boolean
  onClose: () => void
}

export const GuideDialog = ({ open, onClose }: GuideDialogProps) => {
  const { t } = useI18n()
  return (
    <Modal
      open={open}
      title={t('guide.title')}
      closeLabel={t('guide.close')}
      size={ModalSize.Lg}
      onClose={onClose}
    >
      <div className={STACK}>
        <p className={TEXT_BODY}>{t('guide.intro')}</p>
        <ol className={STACK}>
          {GUIDE_STEPS.map((step, index) => (
            <li key={step.title} className={GUIDE_STEP}>
              <span className={GUIDE_STEP_NUMBER} aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3 className={GUIDE_STEP_TITLE}>{t(step.title)}</h3>
                <p className={GUIDE_STEP_BODY}>{t(step.body)}</p>
              </div>
            </li>
          ))}
        </ol>
        <GmailGuide />
        <div className={GUIDE_FOOTER}>
          <Button onClick={onClose}>{t('guide.start')}</Button>
        </div>
      </div>
    </Modal>
  )
}
