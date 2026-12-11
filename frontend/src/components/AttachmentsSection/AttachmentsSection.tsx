'use client'

import { useCallback } from 'react'

import { Badge, Button, ButtonSize, ButtonVariant, Show, STACK, TrashIcon } from '@design-system'
import { ACTION_ROW, SECTION_TITLE } from '@design-system/styles/email.styles'
import { COMMENT_ITEM } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { AttachmentPicker } from '@components/AttachmentPicker/AttachmentPicker'
import { useI18n } from '@contexts/I18nContext'
import type { AttachmentView } from '@generated/openapi'
import type { useAttachments } from '@hooks/useAttachments'
import { formatFileSize } from '@utils/attachment-files'

export type AttachmentsSectionProps = {
  attachments: AttachmentView[]
  actions: ReturnType<typeof useAttachments>
}

export const AttachmentsSection = ({ attachments, actions }: AttachmentsSectionProps) => {
  const { t } = useI18n()
  const { add, remove } = actions
  const removeOne = useCallback((id: string) => () => remove.run(id), [remove])

  return (
    <section className={STACK}>
      <h4 className={SECTION_TITLE}>{t('attachments.title')}</h4>
      <Show when={attachments.length === 0}>
        <p className={TEXT_MUTED}>{t('attachments.empty')}</p>
      </Show>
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
                onClick={removeOne(item.id)}
              >
                <TrashIcon className="size-4" />
              </Button>
            </div>
            <p className={`${TEXT_MUTED} whitespace-pre-wrap break-words`}>{item.preview}</p>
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
      <p className={TEXT_MUTED}>{t('attachments.nextRun')}</p>
    </section>
  )
}
