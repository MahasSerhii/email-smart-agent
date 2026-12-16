'use client'

import { useCallback } from 'react'

import { Badge, Pagination, Show, STACK, TEXT_MUTED } from '@design-system'
import {
  ACTIVITY_BADGE,
  ACTIVITY_ROW,
  ACTIVITY_SUBJECT,
  MANAGER_LIST,
} from '@design-system/styles/manage.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { ACTIVITY_LABELS, ACTIVITY_VARIANTS, isActivityAction } from '@constants/activity.constants'
import { useI18n } from '@contexts/I18nContext'
import type { ActivityEvent } from '@generated/openapi'
import { useActivity } from '@hooks/useActivity'
import { formatDateTime, formatSender } from '@utils/email-format'

export type ActivityPanelProps = {
  onOpenEmail: (emailId: string) => void
}

type ActivityRowProps = {
  event: ActivityEvent
  onOpen: (emailId: string) => void
}

const ActivityRow = ({ event, onOpen }: ActivityRowProps) => {
  const { t, locale } = useI18n()
  const open = useCallback(() => onOpen(event.emailId), [onOpen, event.emailId])
  if (!isActivityAction(event.action)) return null

  return (
    <li>
      <button type="button" className={ACTIVITY_ROW} onClick={open}>
        <time dateTime={event.createdAt} className={TEXT_MUTED}>
          {formatDateTime(event.createdAt, locale)}
        </time>
        <Badge variant={ACTIVITY_VARIANTS[event.action]} className={ACTIVITY_BADGE}>
          {t(ACTIVITY_LABELS[event.action])}
        </Badge>
        <span className={ACTIVITY_SUBJECT}>
          {event.subject} · {formatSender(event.fromAddress)}
        </span>
      </button>
    </li>
  )
}

export const ActivityPanel = ({ onOpenEmail }: ActivityPanelProps) => {
  const { t } = useI18n()
  const activity = useActivity()

  return (
    <section className={STACK}>
      <p className={TEXT_MUTED}>{t('activity.hint')}</p>
      <Show when={activity.isLoaded && activity.total === 0}>
        <p className={TEXT_MUTED}>{t('activity.empty')}</p>
      </Show>
      <ul className={MANAGER_LIST}>
        {activity.items.map((event) => (
          <ActivityRow key={event.id} event={event} onOpen={onOpenEmail} />
        ))}
      </ul>
      <Show when={activity.pageCount > 1}>
        <Pagination
          rangeLabel={t('pagination.range', {
            from: activity.start + 1,
            to: activity.end,
            total: activity.total,
          })}
          previousLabel={t('pagination.previous')}
          nextLabel={t('pagination.next')}
          hasPrevious={activity.hasPrevious}
          hasNext={activity.hasNext}
          onPrevious={activity.previous}
          onNext={activity.next}
        />
      </Show>
      <ErrorNotice error={activity.error} />
    </section>
  )
}
