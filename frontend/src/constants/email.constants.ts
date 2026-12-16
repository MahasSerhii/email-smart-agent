import type { MessageKey } from '@locales'
import { BadgeVariant } from '@design-system'

import {
  DraftStatus,
  EmailCategory,
  EmailSort,
  EmailView,
  LabelColor,
  PriorityRuleKind,
  RunStatus,
  StepStatus,
  ThreadStatus,
  Urgency,
} from './api.enums'

interface BadgeSpec {
  variant: BadgeVariant
  label: MessageKey
  hint?: MessageKey
}

export const CATEGORY_BADGES: Record<EmailCategory, BadgeSpec> = {
  [EmailCategory.OrderStatus]: {
    variant: BadgeVariant.Info,
    label: 'category.order_status',
    hint: 'category.order_status.hint',
  },
  [EmailCategory.Scheduling]: {
    variant: BadgeVariant.Info,
    label: 'category.scheduling',
    hint: 'category.scheduling.hint',
  },
  [EmailCategory.ProductQuestion]: {
    variant: BadgeVariant.Info,
    label: 'category.product_question',
    hint: 'category.product_question.hint',
  },
  [EmailCategory.Complaint]: {
    variant: BadgeVariant.Warning,
    label: 'category.complaint',
    hint: 'category.complaint.hint',
  },
  [EmailCategory.Legal]: {
    variant: BadgeVariant.Danger,
    label: 'category.legal',
    hint: 'category.legal.hint',
  },
  [EmailCategory.Payment]: {
    variant: BadgeVariant.Danger,
    label: 'category.payment',
    hint: 'category.payment.hint',
  },
  [EmailCategory.Other]: {
    variant: BadgeVariant.Neutral,
    label: 'category.other',
    hint: 'category.other.hint',
  },
}

export const URGENCY_BADGES: Record<Urgency, BadgeSpec> = {
  [Urgency.Low]: { variant: BadgeVariant.Neutral, label: 'urgency.low', hint: 'urgency.low.hint' },
  [Urgency.Normal]: {
    variant: BadgeVariant.Info,
    label: 'urgency.normal',
    hint: 'urgency.normal.hint',
  },
  [Urgency.High]: {
    variant: BadgeVariant.Warning,
    label: 'urgency.high',
    hint: 'urgency.high.hint',
  },
}

export const RUN_STATUS_BADGES: Record<RunStatus, BadgeSpec> = {
  [RunStatus.Queued]: {
    variant: BadgeVariant.Neutral,
    label: 'run.queued',
    hint: 'run.queued.hint',
  },
  [RunStatus.Running]: {
    variant: BadgeVariant.Info,
    label: 'run.running',
    hint: 'run.running.hint',
  },
  [RunStatus.Completed]: {
    variant: BadgeVariant.Success,
    label: 'run.completed',
    hint: 'run.completed.hint',
  },
  [RunStatus.Escalated]: {
    variant: BadgeVariant.Warning,
    label: 'run.escalated',
    hint: 'run.escalated.hint',
  },
  [RunStatus.Failed]: {
    variant: BadgeVariant.Danger,
    label: 'run.failed',
    hint: 'run.failed.hint',
  },
}

export const DRAFT_STATUS_BADGES: Record<DraftStatus, BadgeSpec> = {
  [DraftStatus.Pending]: {
    variant: BadgeVariant.Warning,
    label: 'draft.pending',
    hint: 'draft.pending.hint',
  },
  [DraftStatus.Approved]: {
    variant: BadgeVariant.Success,
    label: 'draft.approved',
    hint: 'draft.approved.hint',
  },
  [DraftStatus.Edited]: {
    variant: BadgeVariant.Success,
    label: 'draft.edited',
    hint: 'draft.edited.hint',
  },
  [DraftStatus.Rejected]: {
    variant: BadgeVariant.Neutral,
    label: 'draft.rejected',
    hint: 'draft.rejected.hint',
  },
}

export const STEP_STATUS_BADGES: Record<StepStatus, BadgeSpec> = {
  [StepStatus.Ok]: { variant: BadgeVariant.Success, label: 'step.ok' },
  [StepStatus.Blocked]: { variant: BadgeVariant.Danger, label: 'step.blocked' },
  [StepStatus.Error]: { variant: BadgeVariant.Warning, label: 'step.error' },
}

export const VIEW_LABELS: Record<EmailView, MessageKey> = {
  [EmailView.All]: 'view.all',
  [EmailView.Inbox]: 'view.inbox',
  [EmailView.Important]: 'view.important',
  [EmailView.Spam]: 'view.spam',
  [EmailView.Trash]: 'view.trash',
}

export const SORT_LABELS: Record<EmailSort, MessageKey> = {
  [EmailSort.Received]: 'sort.received',
  [EmailSort.Urgency]: 'sort.urgency',
  [EmailSort.Category]: 'sort.category',
  [EmailSort.Sender]: 'sort.sender',
  [EmailSort.Subject]: 'sort.subject',
  [EmailSort.Status]: 'sort.status',
  [EmailSort.Label]: 'sort.label',
  [EmailSort.Starred]: 'sort.starred',
  [EmailSort.Attachments]: 'sort.attachments',
}

export const LABEL_COLOR_NAMES: Record<LabelColor, MessageKey> = {
  [LabelColor.Slate]: 'color.slate',
  [LabelColor.Red]: 'color.red',
  [LabelColor.Orange]: 'color.orange',
  [LabelColor.Amber]: 'color.amber',
  [LabelColor.Green]: 'color.green',
  [LabelColor.Teal]: 'color.teal',
  [LabelColor.Blue]: 'color.blue',
  [LabelColor.Violet]: 'color.violet',
  [LabelColor.Pink]: 'color.pink',
}

export const STEP_TITLES: Record<string, MessageKey> = {
  screening: 'step.screening',
  classify: 'step.classify',
  thread_history: 'step.thread_history',
  check_data: 'step.check_data',
  act: 'step.act',
  search_knowledge_base: 'step.tool.search_knowledge_base',
  check_calendar: 'step.tool.check_calendar',
  lookup_order: 'step.tool.lookup_order',
  escalate_to_human: 'step.tool.escalate_to_human',
}

export const PRIORITY_KIND_LABELS: Record<PriorityRuleKind, MessageKey> = {
  [PriorityRuleKind.NewEmail]: 'priority.kind.new_email',
  [PriorityRuleKind.Keywords]: 'priority.kind.keywords',
  [PriorityRuleKind.FirstFromSenderToday]: 'priority.kind.first_from_sender_today',
  [PriorityRuleKind.RepeatFromSenderToday]: 'priority.kind.repeat_from_sender_today',
  [PriorityRuleKind.HasAttachment]: 'priority.kind.has_attachment',
}

export const THREAD_STATUS_BADGES: Record<ThreadStatus, BadgeSpec> = {
  [ThreadStatus.Open]: {
    variant: BadgeVariant.Info,
    label: 'thread.open',
    hint: 'thread.open.hint',
  },
  [ThreadStatus.Pending]: {
    variant: BadgeVariant.Warning,
    label: 'thread.pending',
    hint: 'thread.pending.hint',
  },
  [ThreadStatus.Closed]: {
    variant: BadgeVariant.Neutral,
    label: 'thread.closed',
    hint: 'thread.closed.hint',
  },
}
