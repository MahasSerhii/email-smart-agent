'use client'

import { Alert, AlertVariant, Badge, Show, STACK } from '@design-system'
import { EMAIL_BODY } from '@design-system/styles/email.styles'
import { ROW_BETWEEN } from '@design-system/styles/layout.styles'

import { DraftStatus } from '@constants/api.enums'
import { DRAFT_STATUS_BADGES } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { DraftView } from '@generated/openapi'

export type DraftResultProps = { draft: DraftView; sendingEnabled: boolean }

export const DraftResult = ({ draft, sendingEnabled }: DraftResultProps) => {
  const { t } = useI18n()
  const badge = DRAFT_STATUS_BADGES[draft.status]
  const wasApproved = draft.status === DraftStatus.Approved || draft.status === DraftStatus.Edited
  return (
    <div className={STACK}>
      <div className={ROW_BETWEEN}>
        <span className="font-medium">{draft.subject}</span>
        <Badge variant={badge.variant}>{t(badge.label)}</Badge>
      </div>
      <div className={EMAIL_BODY}>{draft.body}</div>
      <Show when={wasApproved}>
        <Alert variant={AlertVariant.Success}>
          {sendingEnabled ? t('review.sentNotice') : t('review.outboxNotice')}
        </Alert>
      </Show>
    </div>
  )
}
