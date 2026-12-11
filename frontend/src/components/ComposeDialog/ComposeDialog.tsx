'use client'

import { Modal, ModalSize } from '@design-system'

import { EmailComposer, type EmailComposerProps } from '@components/EmailComposer/EmailComposer'
import { useI18n } from '@contexts/I18nContext'

export type ComposeDialogProps = EmailComposerProps & {
  open: boolean
  onClose: () => void
}

export const ComposeDialog = ({ open, onClose, ...composer }: ComposeDialogProps) => {
  const { t } = useI18n()
  return (
    <Modal
      open={open}
      title={t('compose.title')}
      closeLabel={t('compose.close')}
      size={ModalSize.Lg}
      onClose={onClose}
    >
      <EmailComposer {...composer} />
    </Modal>
  )
}
