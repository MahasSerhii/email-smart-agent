'use client'

import { Badge, BadgeVariant, Show } from '@design-system'
import { BADGE_ROW } from '@design-system/styles/email.styles'

import {
  CATEGORY_BADGES,
  DRAFT_STATUS_BADGES,
  RUN_STATUS_BADGES,
  URGENCY_BADGES,
} from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { DraftStatus, EmailCategory, RunStatus, Urgency } from '@generated/openapi'

export type EmailBadgesProps = {
  category: EmailCategory | null
  urgency: Urgency | null
  language: string | null
  injectionSuspected: boolean
  runStatus: RunStatus | null
  draftStatus: DraftStatus | null
}

export const EmailBadges = ({
  category,
  urgency,
  language,
  injectionSuspected,
  runStatus,
  draftStatus,
}: EmailBadgesProps) => {
  const { t } = useI18n()
  return (
    <div className={BADGE_ROW}>
      <Show when={runStatus}>
        {(status) => (
          <Badge variant={RUN_STATUS_BADGES[status].variant}>
            {t(RUN_STATUS_BADGES[status].label)}
          </Badge>
        )}
      </Show>
      <Show when={category}>
        {(value) => (
          <Badge variant={CATEGORY_BADGES[value].variant}>{t(CATEGORY_BADGES[value].label)}</Badge>
        )}
      </Show>
      <Show when={urgency}>
        {(value) => (
          <Badge variant={URGENCY_BADGES[value].variant}>{t(URGENCY_BADGES[value].label)}</Badge>
        )}
      </Show>
      <Show when={language}>{(value) => <Badge>{value.toUpperCase()}</Badge>}</Show>
      <Show when={draftStatus}>
        {(status) => (
          <Badge variant={DRAFT_STATUS_BADGES[status].variant}>
            {t(DRAFT_STATUS_BADGES[status].label)}
          </Badge>
        )}
      </Show>
      <Show when={injectionSuspected}>
        <Badge variant={BadgeVariant.Danger}>{t('badge.injection')}</Badge>
      </Show>
    </div>
  )
}
