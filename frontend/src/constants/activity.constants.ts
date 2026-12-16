import { BadgeVariant } from '@design-system'

import type { MessageKey } from '@locales'

import { AuditAction } from './api.enums'

export const ACTIVITY_ACTIONS = [
  AuditAction.EmailReceived,
  AuditAction.DraftCreated,
  AuditAction.Escalated,
  AuditAction.EmailIgnored,
  AuditAction.InjectionSuspected,
  AuditAction.RunFailed,
  AuditAction.DraftApproved,
  AuditAction.DraftEdited,
  AuditAction.DraftRejected,
  AuditAction.AutoReplyQueued,
  AuditAction.AutoReplySkipped,
  AuditAction.MailSent,
  AuditAction.MailSendFailed,
  AuditAction.MailCancelled,
] as const

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number]

export const ACTIVITY_LABELS: Record<ActivityAction, MessageKey> = {
  [AuditAction.EmailReceived]: 'activity.emailReceived',
  [AuditAction.DraftCreated]: 'activity.draftCreated',
  [AuditAction.Escalated]: 'activity.escalated',
  [AuditAction.EmailIgnored]: 'activity.emailIgnored',
  [AuditAction.InjectionSuspected]: 'activity.injection',
  [AuditAction.RunFailed]: 'activity.runFailed',
  [AuditAction.DraftApproved]: 'activity.replyApproved',
  [AuditAction.DraftEdited]: 'activity.replyEdited',
  [AuditAction.DraftRejected]: 'activity.draftRejected',
  [AuditAction.AutoReplyQueued]: 'activity.autoReplyQueued',
  [AuditAction.AutoReplySkipped]: 'activity.autoReplySkipped',
  [AuditAction.MailSent]: 'activity.mailSent',
  [AuditAction.MailSendFailed]: 'activity.mailSendFailed',
  [AuditAction.MailCancelled]: 'activity.mailCancelled',
}

export const ACTIVITY_VARIANTS: Record<ActivityAction, BadgeVariant> = {
  [AuditAction.EmailReceived]: BadgeVariant.Info,
  [AuditAction.DraftCreated]: BadgeVariant.Neutral,
  [AuditAction.Escalated]: BadgeVariant.Warning,
  [AuditAction.EmailIgnored]: BadgeVariant.Neutral,
  [AuditAction.InjectionSuspected]: BadgeVariant.Danger,
  [AuditAction.RunFailed]: BadgeVariant.Danger,
  [AuditAction.DraftApproved]: BadgeVariant.Success,
  [AuditAction.DraftEdited]: BadgeVariant.Success,
  [AuditAction.DraftRejected]: BadgeVariant.Neutral,
  [AuditAction.AutoReplyQueued]: BadgeVariant.Info,
  [AuditAction.AutoReplySkipped]: BadgeVariant.Warning,
  [AuditAction.MailSent]: BadgeVariant.Success,
  [AuditAction.MailSendFailed]: BadgeVariant.Danger,
  [AuditAction.MailCancelled]: BadgeVariant.Neutral,
}

export const isActivityAction = (action: string): action is ActivityAction =>
  (ACTIVITY_ACTIONS as readonly string[]).includes(action)
