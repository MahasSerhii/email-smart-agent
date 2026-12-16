import type { MessageKey } from '@locales'
import { BadgeVariant } from '@design-system'

import { BadgeKey, DraftStatus, EmailCategory, RunStatus, ThreadStatus, Urgency } from './api.enums'
import {
  CATEGORY_BADGES,
  DRAFT_STATUS_BADGES,
  RUN_STATUS_BADGES,
  THREAD_STATUS_BADGES,
  URGENCY_BADGES,
} from './email.constants'

export const CATEGORY_KEYS: Record<EmailCategory, BadgeKey> = {
  [EmailCategory.OrderStatus]: BadgeKey.CategoryOrderStatus,
  [EmailCategory.Scheduling]: BadgeKey.CategoryScheduling,
  [EmailCategory.ProductQuestion]: BadgeKey.CategoryProductQuestion,
  [EmailCategory.Complaint]: BadgeKey.CategoryComplaint,
  [EmailCategory.Legal]: BadgeKey.CategoryLegal,
  [EmailCategory.Payment]: BadgeKey.CategoryPayment,
  [EmailCategory.Other]: BadgeKey.CategoryOther,
}

export const URGENCY_KEYS: Record<Urgency, BadgeKey> = {
  [Urgency.Low]: BadgeKey.UrgencyLow,
  [Urgency.Normal]: BadgeKey.UrgencyNormal,
  [Urgency.High]: BadgeKey.UrgencyHigh,
}

export const RUN_KEYS: Record<RunStatus, BadgeKey> = {
  [RunStatus.Queued]: BadgeKey.RunQueued,
  [RunStatus.Running]: BadgeKey.RunRunning,
  [RunStatus.Completed]: BadgeKey.RunCompleted,
  [RunStatus.Escalated]: BadgeKey.RunEscalated,
  [RunStatus.Failed]: BadgeKey.RunFailed,
}

export const DRAFT_KEYS: Record<DraftStatus, BadgeKey> = {
  [DraftStatus.Pending]: BadgeKey.DraftPending,
  [DraftStatus.Approved]: BadgeKey.DraftApproved,
  [DraftStatus.Edited]: BadgeKey.DraftEdited,
  [DraftStatus.Rejected]: BadgeKey.DraftRejected,
}

export const THREAD_KEYS: Record<ThreadStatus, BadgeKey> = {
  [ThreadStatus.Open]: BadgeKey.ThreadOpen,
  [ThreadStatus.Pending]: BadgeKey.ThreadPending,
  [ThreadStatus.Closed]: BadgeKey.ThreadClosed,
}

export interface BadgeCatalogItem {
  key: BadgeKey
  label: MessageKey
  hint: MessageKey
  variant: BadgeVariant
}

export interface BadgeCatalogGroup {
  title: MessageKey
  items: BadgeCatalogItem[]
}

const fromSpecs = <T extends string>(
  keys: Record<T, BadgeKey>,
  specs: Record<T, { variant: BadgeVariant; label: MessageKey; hint?: MessageKey }>,
): BadgeCatalogItem[] =>
  (Object.keys(keys) as T[]).map((id) => ({
    key: keys[id],
    label: specs[id].label,
    hint: specs[id].hint ?? specs[id].label,
    variant: specs[id].variant,
  }))

export const BADGE_CATALOG: BadgeCatalogGroup[] = [
  { title: 'badges.group.category', items: fromSpecs(CATEGORY_KEYS, CATEGORY_BADGES) },
  { title: 'badges.group.urgency', items: fromSpecs(URGENCY_KEYS, URGENCY_BADGES) },
  { title: 'badges.group.run', items: fromSpecs(RUN_KEYS, RUN_STATUS_BADGES) },
  { title: 'badges.group.draft', items: fromSpecs(DRAFT_KEYS, DRAFT_STATUS_BADGES) },
  { title: 'badges.group.thread', items: fromSpecs(THREAD_KEYS, THREAD_STATUS_BADGES) },
  {
    title: 'badges.group.other',
    items: [
      {
        key: BadgeKey.Language,
        label: 'badges.language',
        hint: 'badge.language.hint',
        variant: BadgeVariant.Neutral,
      },
      {
        key: BadgeKey.Injection,
        label: 'badge.injection',
        hint: 'badge.injection.hint',
        variant: BadgeVariant.Danger,
      },
    ],
  },
]
