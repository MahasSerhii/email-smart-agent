'use client'

import type { ReactNode } from 'react'

import { Badge, Show, STACK } from '@design-system'
import { EMAIL_BODY } from '@design-system/styles/email.styles'
import { ROW_BETWEEN } from '@design-system/styles/layout.styles'

import { ReplyMessage } from '@components/ReplyMessage/ReplyMessage'
import { DRAFT_STATUS_BADGES } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { DraftView, OutboxItem } from '@generated/openapi'

export type DraftResultProps = {
  draft: DraftView
  outbox: OutboxItem | null
  onChanged: () => Promise<void>
  notes?: ReactNode
}

export const DraftResult = ({ draft, outbox, onChanged, notes }: DraftResultProps) => {
  const { t } = useI18n()
  const badge = DRAFT_STATUS_BADGES[draft.status]
  return (
    <Show
      when={outbox}
      fallback={
        <div className={STACK}>
          <div className={ROW_BETWEEN}>
            <span className="font-medium">{draft.subject}</span>
            <Badge variant={badge.variant}>{t(badge.label)}</Badge>
          </div>
          <div className={EMAIL_BODY}>{draft.body}</div>
          {notes}
        </div>
      }
    >
      {(item) => (
        <ReplyMessage
          item={item}
          onChanged={onChanged}
          notes={notes}
          extraBadge={<Badge variant={badge.variant}>{t(badge.label)}</Badge>}
        />
      )}
    </Show>
  )
}
