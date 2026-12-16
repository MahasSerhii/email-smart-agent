'use client'

import { ConfirmDialog } from '@components/ConfirmDialog/ConfirmDialog'
import { useI18n } from '@contexts/I18nContext'
import type { useConfirmDelete } from '@hooks/useConfirmDelete'
import type { MessageKey } from '@locales'

export type ConfirmDeleteDialogProps = {
  state: ReturnType<typeof useConfirmDelete>
  message: MessageKey
  subject?: string
  title?: MessageKey
  confirmLabel?: MessageKey
}

export const ConfirmDeleteDialog = ({
  state,
  message,
  subject,
  title = 'confirm.deleteTitle',
  confirmLabel = 'confirm.delete',
}: ConfirmDeleteDialogProps) => {
  const { t } = useI18n()
  return (
    <ConfirmDialog
      open={state.isOpen}
      title={t(title)}
      message={t(message)}
      subject={subject}
      confirmLabel={t(confirmLabel)}
      isPending={state.isPending}
      onConfirm={state.confirm}
      onClose={state.close}
    />
  )
}
