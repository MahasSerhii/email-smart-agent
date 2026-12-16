import { EmailStatus } from './api.enums'
import type { EmailFlags } from '@requests/emails.requests'
import type { MessageKey } from '@locales'

export enum BulkAction {
  Star = 'star',
  Unstar = 'unstar',
  Spam = 'spam',
  NotSpam = 'not_spam',
  Trash = 'trash',
  Restore = 'restore',
  DeleteForever = 'delete_forever',
  MarkAwaitingReview = 'mark_awaiting_review',
  MarkApproved = 'mark_approved',
  MarkRejected = 'mark_rejected',
  MarkEscalated = 'mark_escalated',
  MarkProcessing = 'mark_processing',
  MarkFailed = 'mark_failed',
}

export const BULK_FLAGS: Partial<Record<BulkAction, EmailFlags>> = {
  [BulkAction.Star]: { starred: true },
  [BulkAction.Unstar]: { starred: false },
  [BulkAction.Spam]: { spam: true },
  [BulkAction.NotSpam]: { spam: false },
  [BulkAction.MarkAwaitingReview]: { status: EmailStatus.AwaitingReview },
  [BulkAction.MarkApproved]: { status: EmailStatus.Approved },
  [BulkAction.MarkRejected]: { status: EmailStatus.Rejected },
  [BulkAction.MarkEscalated]: { status: EmailStatus.Escalated },
  [BulkAction.MarkProcessing]: { status: EmailStatus.Processing },
  [BulkAction.MarkFailed]: { status: EmailStatus.Failed },
}

export const BULK_STATUS_ACTIONS: Record<EmailStatus, BulkAction> = {
  [EmailStatus.AwaitingReview]: BulkAction.MarkAwaitingReview,
  [EmailStatus.Approved]: BulkAction.MarkApproved,
  [EmailStatus.Rejected]: BulkAction.MarkRejected,
  [EmailStatus.Escalated]: BulkAction.MarkEscalated,
  [EmailStatus.Processing]: BulkAction.MarkProcessing,
  [EmailStatus.Failed]: BulkAction.MarkFailed,
}

export const BULK_LABELS: Record<BulkAction, MessageKey> = {
  [BulkAction.Star]: 'bulk.star',
  [BulkAction.Unstar]: 'bulk.unstar',
  [BulkAction.Spam]: 'bulk.spam',
  [BulkAction.NotSpam]: 'bulk.notSpam',
  [BulkAction.Trash]: 'bulk.trash',
  [BulkAction.Restore]: 'bulk.restore',
  [BulkAction.DeleteForever]: 'bulk.deleteForever',
  [BulkAction.MarkAwaitingReview]: 'overview.awaitingReview',
  [BulkAction.MarkApproved]: 'overview.approved',
  [BulkAction.MarkRejected]: 'overview.rejected',
  [BulkAction.MarkEscalated]: 'overview.escalated',
  [BulkAction.MarkProcessing]: 'overview.processing',
  [BulkAction.MarkFailed]: 'overview.failed',
}
