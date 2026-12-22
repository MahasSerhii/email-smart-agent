'use client'

import { useCallback, type ReactNode } from 'react'

import { Alert, AlertVariant, Badge, Button, ButtonVariant, Show } from '@design-system'
import { EMAIL_BODY } from '@design-system/styles/email.styles'
import { REPLY_STATUS_ROW } from '@design-system/styles/reply.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { ReplyBadge } from '@components/ReplyBadge/ReplyBadge'
import { ReplyCard } from '@components/ReplyCard/ReplyCard'
import { OutboxOrigin, OutboxStatus, type SendFailure } from '@constants/api.enums'
import { OUTBOX_STATUS_LABELS, OUTBOX_STATUS_VARIANTS } from '@constants/outbox.constants'
import { SEND_FAILURE_NOTES } from '@constants/reply-source.constants'
import { useI18n } from '@contexts/I18nContext'
import type { OutboxItem } from '@generated/openapi'
import { useAsyncAction } from '@hooks/useAsyncAction'
import { usePolling } from '@hooks/usePolling'
import { useSecondsLeft } from '@hooks/useSecondsLeft'
import { cancelOutbox } from '@requests/meta.requests'
import { formatDateTime } from '@utils/email-format'

const POLL_MS = 1000

export type ReplyMessageProps = {
  item: OutboxItem
  onChanged: () => Promise<void>
  extraBadge?: ReactNode
  notes?: ReactNode
}

export const ReplyMessage = ({ item, onChanged, extraBadge, notes }: ReplyMessageProps) => {
  const { t, locale } = useI18n()
  const status = item.status as OutboxStatus
  const isQueued = status === OutboxStatus.Queued
  const secondsLeft = useSecondsLeft(item.sendAt, isQueued)
  usePolling(onChanged, isQueued && secondsLeft === 0, POLL_MS)
  const stopOne = useCallback(async () => {
    await cancelOutbox(item.id)
    await onChanged()
  }, [item.id, onChanged])
  const stop = useAsyncAction(stopOne)

  return (
    <ReplyCard
      notes={notes}
      toAddress={item.toAddress}
      badges={
        <>
          {extraBadge}
          <ReplyBadge origin={item.origin} />
        </>
      }
      time={
        <time dateTime={item.createdAt} className={TEXT_MUTED}>
          {formatDateTime(item.createdAt, locale)}
        </time>
      }
    >
      <div className={EMAIL_BODY}>{item.body}</div>
      <div className={REPLY_STATUS_ROW}>
        <Badge variant={OUTBOX_STATUS_VARIANTS[status]}>
          {t(OUTBOX_STATUS_LABELS[status], { seconds: secondsLeft })}
        </Badge>
        <Show when={isQueued}>
          <Button variant={ButtonVariant.Danger} loading={stop.isPending} onClick={stop.run}>
            {t('reply.stop')}
          </Button>
        </Show>
      </div>
      <Show when={isQueued}>
        <Alert variant={AlertVariant.Info}>{t('reply.stopHint')}</Alert>
      </Show>
      <Show when={status === OutboxStatus.Sent && item.sentAt}>
        {(sentAt) => (
          <Alert variant={AlertVariant.Success}>
            {t(item.origin === OutboxOrigin.Auto ? 'reply.sentAuto' : 'reply.sentApproved', {
              time: formatDateTime(sentAt, locale),
            })}
          </Alert>
        )}
      </Show>
      <Show when={status === OutboxStatus.Failed}>
        <Alert variant={AlertVariant.Danger}>
          {t(SEND_FAILURE_NOTES[item.failureReason as SendFailure] ?? 'review.sendFailedNotice')}
        </Alert>
      </Show>
      <Show when={status === OutboxStatus.Saved}>
        <Alert variant={AlertVariant.Info}>{t('review.outboxNotice')}</Alert>
      </Show>
    </ReplyCard>
  )
}
