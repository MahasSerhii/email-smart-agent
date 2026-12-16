'use client'

import {
  Badge,
  Button,
  ButtonSize,
  ButtonVariant,
  Disclosure,
  PaperclipIcon,
  Show,
  STACK,
  TrashIcon,
} from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import { COMMENT_ITEM } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { AttachmentPicker } from '@components/AttachmentPicker/AttachmentPicker'
import { ConfirmDeleteDialog } from '@components/ConfirmDeleteDialog/ConfirmDeleteDialog'
import { useI18n } from '@contexts/I18nContext'
import type { AttachmentView } from '@generated/openapi'
import { useConfirmDelete } from '@hooks/useConfirmDelete'
import type { useAttachments } from '@hooks/useAttachments'
import { formatFileSize } from '@utils/attachment-files'

export type AttachmentsSectionProps = {
  attachments: AttachmentView[]
  actions: ReturnType<typeof useAttachments>
  showPreview?: boolean
}

export const AttachmentsSection = ({
  attachments,
  actions,
  showPreview = true,
}: AttachmentsSectionProps) => {
  const { t } = useI18n()
  const { add, remove } = actions
  const confirmDelete = useConfirmDelete(remove.run)

  return (
    <Show when={attachments.length > 0}>
      <Disclosure
        defaultOpen
        title={
          <span className="inline-flex items-center gap-2">
            <PaperclipIcon className="size-4" />
            {t('attachments.title')} ({attachments.length})
          </span>
        }
      >
        <ul className={STACK}>
          {attachments.map((item) => (
            <li key={item.id} className={COMMENT_ITEM}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 font-medium">
                  <span className="truncate">{item.filename}</span>
                  <Badge>{t(`attachments.kind.${item.kind}`)}</Badge>
                  <span className={TEXT_MUTED}>{formatFileSize(item.sizeBytes)}</span>
                </span>
                <Button
                  variant={ButtonVariant.Ghost}
                  size={ButtonSize.IconRound}
                  disabled={remove.isPending}
                  aria-label={t('attachments.remove', { name: item.filename })}
                  onClick={confirmDelete.ask(item.id)}
                >
                  <TrashIcon className="size-4" />
                </Button>
              </div>
              <Show when={showPreview}>
                <p className={`${TEXT_MUTED} whitespace-pre-wrap break-words`}>{item.preview}</p>
              </Show>
            </li>
          ))}
        </ul>
        <div className={ACTION_ROW}>
          <AttachmentPicker
            existingCount={attachments.length}
            loading={add.isPending}
            onPick={add.run}
          />
        </div>
        <ConfirmDeleteDialog
          state={confirmDelete}
          message="confirm.message.attachment"
          subject={attachments.find((item) => item.id === confirmDelete.targetId)?.filename}
        />
      </Disclosure>
    </Show>
  )
}
