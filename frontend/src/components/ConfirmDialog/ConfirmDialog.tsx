'use client'

import { Button, ButtonVariant, Modal, ModalSize, Show, STACK, TEXT_MUTED } from '@design-system'
import { ACTION_ROW, DIALOG_SUBJECT } from '@design-system/styles/email.styles'

import { useI18n } from '@contexts/I18nContext'

export type ConfirmDialogProps = {
  open: boolean
  title: string
  message: string
  subject?: string
  confirmLabel: string
  isPending: boolean
  onConfirm: () => void
  onClose: () => void
}

export const ConfirmDialog = ({
  open,
  title,
  message,
  subject,
  confirmLabel,
  isPending,
  onConfirm,
  onClose,
}: ConfirmDialogProps) => {
  const { t } = useI18n()
  return (
    <Modal
      open={open}
      title={title}
      closeLabel={t('confirm.close')}
      size={ModalSize.Md}
      onClose={onClose}
    >
      <div className={STACK}>
        <Show when={subject}>{(name) => <p className={DIALOG_SUBJECT}>{name}</p>}</Show>
        <p className={TEXT_MUTED}>{message}</p>
        <div className={ACTION_ROW}>
          <Button variant={ButtonVariant.Danger} loading={isPending} onClick={onConfirm}>
            {confirmLabel}
          </Button>
          <Button variant={ButtonVariant.Ghost} disabled={isPending} onClick={onClose}>
            {t('confirm.cancel')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
