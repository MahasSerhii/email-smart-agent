import { BadgeVariant } from '@design-system'

import type { OutboxStatus as ApiOutboxStatus } from '@generated/openapi'
import type { MessageKey } from '@locales'

import { OutboxStatus } from './api.enums'

export const OUTBOX_STATUS_VARIANTS: Record<ApiOutboxStatus, BadgeVariant> = {
  [OutboxStatus.Saved]: BadgeVariant.Neutral,
  [OutboxStatus.Queued]: BadgeVariant.Warning,
  [OutboxStatus.Sent]: BadgeVariant.Success,
  [OutboxStatus.Failed]: BadgeVariant.Danger,
  [OutboxStatus.Cancelled]: BadgeVariant.Neutral,
}

export const OUTBOX_STATUS_LABELS: Record<ApiOutboxStatus, MessageKey> = {
  [OutboxStatus.Saved]: 'reply.status.saved',
  [OutboxStatus.Queued]: 'reply.status.queued',
  [OutboxStatus.Sent]: 'reply.status.sent',
  [OutboxStatus.Failed]: 'reply.status.failed',
  [OutboxStatus.Cancelled]: 'reply.status.cancelled',
}
