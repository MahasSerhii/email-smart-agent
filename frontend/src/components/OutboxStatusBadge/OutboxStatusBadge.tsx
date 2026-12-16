'use client'

import { useCallback } from 'react'

import { Badge, BadgeVariant, Button, ButtonSize, ButtonVariant, Show } from '@design-system'

import { OutboxStatus } from '@constants/api.enums'
import { OUTBOX_STATUS_LABELS, OUTBOX_STATUS_VARIANTS } from '@constants/outbox.constants'
import { useI18n } from '@contexts/I18nContext'
import type { OutboxItem } from '@generated/openapi'
import { useAsyncAction } from '@hooks/useAsyncAction'
import { useSecondsLeft } from '@hooks/useSecondsLeft'
import { cancelOutbox } from '@requests/meta.requests'

export type OutboxStatusBadgeProps = { item: OutboxItem; onStopped: () => void }

export const OutboxStatusBadge = ({ item, onStopped }: OutboxStatusBadgeProps) => {
  const { t } = useI18n()
  const status = item.status as OutboxStatus
  const isQueued = status === OutboxStatus.Queued
  const secondsLeft = useSecondsLeft(item.sendAt, isQueued)
  const stopOne = useCallback(async () => {
    await cancelOutbox(item.id)
    onStopped()
  }, [item.id, onStopped])
  const stop = useAsyncAction(stopOne)
  return (
    <>
      <Badge variant={OUTBOX_STATUS_VARIANTS[status] ?? BadgeVariant.Neutral}>
        {t(OUTBOX_STATUS_LABELS[status], { seconds: secondsLeft })}
      </Badge>
      <Show when={isQueued && secondsLeft > 0}>
        <Button
          size={ButtonSize.Sm}
          variant={ButtonVariant.Outline}
          loading={stop.isPending}
          onClick={stop.run}
        >
          {t('reply.stop')}
        </Button>
      </Show>
    </>
  )
}
