'use client'

import { useMemo } from 'react'

import { ArrowLeftIcon, Button, ButtonSize, ButtonVariant, Show } from '@design-system'
import { BADGE_ROW } from '@design-system/styles/email.styles'
import { REVIEW_HEADER, REVIEW_TITLE } from '@design-system/styles/email.styles'
import { ROW } from '@design-system/styles/layout.styles'
import { STACK_TIGHT } from '@design-system/styles/layout.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { EmailBadgePicker } from '@components/EmailBadgePicker/EmailBadgePicker'
import { EmailActions } from '@components/EmailActions/EmailActions'
import { StatusSelect } from './StatusSelect'
import { LabelBadge } from '@components/LabelBadge/LabelBadge'
import { EmailBadges } from '@components/EmailBadges/EmailBadges'
import { useI18n } from '@contexts/I18nContext'
import type { EmailDetailHead, LabelView } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'
import { formatSender, senderAddress } from '@utils/email-format'

export type ReviewHeaderProps = {
  email: EmailDetailHead
  labels: LabelView[]
  actions: ReturnType<typeof useInboxActions>
  onBack: () => void
}

export const ReviewHeader = ({ email, labels, actions, onBack }: ReviewHeaderProps) => {
  const { t } = useI18n()
  const assigned = useMemo(
    () => labels.filter((label) => email.labelIds.includes(label.id)),
    [labels, email.labelIds],
  )
  return (
    <header className={REVIEW_HEADER}>
      <div className={`${ROW} min-w-0 flex-1 items-start`}>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.IconRound}
          aria-label={t('review.back')}
          title={t('review.back')}
          onClick={onBack}
        >
          <ArrowLeftIcon className="size-4" />
        </Button>
        <div className={`${STACK_TIGHT} min-w-0`}>
          <h3 className={REVIEW_TITLE}>{email.subject}</h3>
          <p className={TEXT_MUTED}>
            {formatSender(email.sender)} · {senderAddress(email.sender)}
          </p>
          <EmailBadges
            category={email.category}
            urgency={email.urgency}
            language={email.language}
            injectionSuspected={email.injectionSuspected}
            runStatus={email.runStatus}
            draftStatus={email.draftStatus}
            outboxStatus={email.outboxStatus}
            outboxSendAt={email.outboxSendAt}
          />
          <Show when={assigned.length > 0}>
            <div className={BADGE_ROW}>
              {assigned.map((label) => (
                <LabelBadge key={label.id} label={label} />
              ))}
            </div>
          </Show>
        </div>
      </div>
      <div className={`${ROW} flex-wrap`}>
        <StatusSelect email={email} actions={actions} />
        <EmailBadgePicker email={email} labels={labels} actions={actions} />
        <EmailActions email={email} actions={actions} />
      </div>
    </header>
  )
}
