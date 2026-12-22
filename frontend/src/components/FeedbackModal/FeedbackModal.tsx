'use client'

import { useCallback } from 'react'

import type { FeedbackInput } from '@app-types/feedback.types'
import { Button, Modal, ModalSize, Show, STACK, TEXT_BODY } from '@design-system'

import { FEEDBACK_EMAIL } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'

import { FeedbackForm } from './FeedbackForm'

export type FeedbackModalProps = {
  open: boolean
  isSent: boolean
  onSend: (feedback: FeedbackInput) => void
  onClose: (neverShow: boolean) => void
}

export const FeedbackModal = ({ open, isSent, onSend, onClose }: FeedbackModalProps) => {
  const { t } = useI18n()
  const closeLater = useCallback(() => onClose(false), [onClose])
  return (
    <Modal
      open={open}
      title={t('feedback.title')}
      closeLabel={t('feedback.close')}
      size={ModalSize.Md}
      onClose={closeLater}
    >
      <Show when={!isSent} fallback={<Thanks onClose={closeLater} />}>
        <FeedbackForm onSend={onSend} onLater={onClose} />
      </Show>
    </Modal>
  )
}

const Thanks = ({ onClose }: { onClose: () => void }) => {
  const { t } = useI18n()
  return (
    <div className={STACK}>
      <p className={TEXT_BODY}>{t('feedback.thanks', { email: FEEDBACK_EMAIL })}</p>
      <Button className="self-end" onClick={onClose}>
        {t('feedback.close')}
      </Button>
    </div>
  )
}
