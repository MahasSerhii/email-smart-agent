'use client'

import { Fragment, type ReactNode } from 'react'

import { Badge, BadgeVariant, Show } from '@design-system'
import { BADGE_ROW } from '@design-system/styles/email.styles'

import { BadgeKey, OutboxStatus } from '@constants/api.enums'
import {
  CATEGORY_KEYS,
  DRAFT_KEYS,
  RUN_KEYS,
  THREAD_KEYS,
  URGENCY_KEYS,
} from '@constants/badge.constants'
import {
  CATEGORY_BADGES,
  DRAFT_STATUS_BADGES,
  RUN_STATUS_BADGES,
  THREAD_STATUS_BADGES,
  URGENCY_BADGES,
} from '@constants/email.constants'
import { OUTBOX_STATUS_LABELS, OUTBOX_STATUS_VARIANTS } from '@constants/outbox.constants'
import { StatusSlot } from '@constants/status-slot.constants'
import { useI18n } from '@contexts/I18nContext'
import { useSecondsLeft } from '@hooks/useSecondsLeft'
import { primaryStatus } from '@utils/primary-status'
import type { MessageKey } from '@locales'
import type {
  OutboxStatus as ApiOutboxStatus,
  DraftStatus,
  EmailCategory,
  RunStatus,
  ThreadStatus,
  Urgency,
} from '@generated/openapi'

export type EmailBadgesProps = {
  category: EmailCategory | null
  urgency: Urgency | null
  language: string | null
  injectionSuspected: boolean
  runStatus: RunStatus | null
  draftStatus: DraftStatus | null
  threadStatus?: ThreadStatus | null
  outboxStatus?: ApiOutboxStatus | null
  outboxSendAt?: string | null
  hidden?: ReadonlySet<BadgeKey>
}

const NONE_HIDDEN: ReadonlySet<BadgeKey> = new Set()

export const EmailBadges = ({
  category,
  urgency,
  language,
  injectionSuspected,
  runStatus,
  draftStatus,
  threadStatus = null,
  outboxStatus = null,
  outboxSendAt = null,
  hidden = NONE_HIDDEN,
}: EmailBadgesProps) => {
  const { t } = useI18n()
  const shown = (key: BadgeKey) => !hidden.has(key)
  const hint = (key: MessageKey | undefined) => (key ? t(key) : undefined)
  const isQueued = outboxStatus === OutboxStatus.Queued
  const secondsLeft = useSecondsLeft(outboxSendAt, isQueued)
  const primary = primaryStatus(runStatus, draftStatus, threadStatus)
  const variantFor = (slot: StatusSlot, variant: BadgeVariant) =>
    primary === slot ? variant : BadgeVariant.Neutral
  const runBadge = (
    <Show when={runStatus && shown(RUN_KEYS[runStatus]) ? runStatus : null}>
      {(status) => (
        <Badge
          variant={variantFor(StatusSlot.Run, RUN_STATUS_BADGES[status].variant)}
          title={hint(RUN_STATUS_BADGES[status].hint)}
        >
          {t(RUN_STATUS_BADGES[status].label)}
        </Badge>
      )}
    </Show>
  )
  const draftBadge = (
    <Show when={draftStatus && shown(DRAFT_KEYS[draftStatus]) ? draftStatus : null}>
      {(status) => (
        <>
          <Badge
            variant={variantFor(StatusSlot.Draft, DRAFT_STATUS_BADGES[status].variant)}
            title={hint(DRAFT_STATUS_BADGES[status].hint)}
          >
            {t(DRAFT_STATUS_BADGES[status].label)}
          </Badge>
          <Show when={outboxStatus}>
            {(sending) => (
              <Badge
                variant={variantFor(StatusSlot.Draft, OUTBOX_STATUS_VARIANTS[sending])}
                title={t('badge.outbox.hint')}
              >
                {t(OUTBOX_STATUS_LABELS[sending], { seconds: secondsLeft })}
              </Badge>
            )}
          </Show>
        </>
      )}
    </Show>
  )
  const threadBadge = (
    <Show when={threadStatus && shown(THREAD_KEYS[threadStatus]) ? threadStatus : null}>
      {(status) => (
        <Badge
          variant={variantFor(StatusSlot.Thread, THREAD_STATUS_BADGES[status].variant)}
          title={hint(THREAD_STATUS_BADGES[status].hint)}
        >
          {t(THREAD_STATUS_BADGES[status].label)}
        </Badge>
      )}
    </Show>
  )
  const slots: Record<StatusSlot, ReactNode> = {
    [StatusSlot.Run]: runBadge,
    [StatusSlot.Draft]: draftBadge,
    [StatusSlot.Thread]: threadBadge,
    [StatusSlot.None]: null,
  }
  const secondary = [StatusSlot.Run, StatusSlot.Draft, StatusSlot.Thread].filter(
    (slot) => slot !== primary,
  )
  return (
    <div className={BADGE_ROW}>
      {slots[primary]}
      <Show when={category && shown(CATEGORY_KEYS[category]) ? category : null}>
        {(value) => (
          <Badge variant={CATEGORY_BADGES[value].variant} title={hint(CATEGORY_BADGES[value].hint)}>
            {t(CATEGORY_BADGES[value].label)}
          </Badge>
        )}
      </Show>
      <Show when={urgency && shown(URGENCY_KEYS[urgency]) ? urgency : null}>
        {(value) => (
          <Badge variant={URGENCY_BADGES[value].variant} title={hint(URGENCY_BADGES[value].hint)}>
            {t(URGENCY_BADGES[value].label)}
          </Badge>
        )}
      </Show>
      <Show when={shown(BadgeKey.Language) ? language : null}>
        {(value) => <Badge title={t('badge.language.hint')}>{value.toUpperCase()}</Badge>}
      </Show>
      {secondary.map((slot) => (
        <Fragment key={slot}>{slots[slot]}</Fragment>
      ))}
      <Show when={injectionSuspected && shown(BadgeKey.Injection)}>
        <Badge variant={BadgeVariant.Danger} title={t('badge.injection.hint')}>
          {t('badge.injection')}
        </Badge>
      </Show>
    </div>
  )
}
