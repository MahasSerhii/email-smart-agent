import type { MessageKey } from '@locales'
import { BadgeVariant } from '@design-system'

import {
  DraftStatus,
  EmailCategory,
  EmailSort,
  EmailView,
  LabelColor,
  RunStatus,
  StepStatus,
  Urgency,
} from './api.enums'

interface BadgeSpec {
  variant: BadgeVariant
  label: MessageKey
}

export const CATEGORY_BADGES: Record<EmailCategory, BadgeSpec> = {
  [EmailCategory.OrderStatus]: { variant: BadgeVariant.Info, label: 'category.order_status' },
  [EmailCategory.Scheduling]: { variant: BadgeVariant.Info, label: 'category.scheduling' },
  [EmailCategory.ProductQuestion]: {
    variant: BadgeVariant.Info,
    label: 'category.product_question',
  },
  [EmailCategory.Complaint]: { variant: BadgeVariant.Warning, label: 'category.complaint' },
  [EmailCategory.Legal]: { variant: BadgeVariant.Danger, label: 'category.legal' },
  [EmailCategory.Medical]: { variant: BadgeVariant.Danger, label: 'category.medical' },
  [EmailCategory.Payment]: { variant: BadgeVariant.Danger, label: 'category.payment' },
  [EmailCategory.Other]: { variant: BadgeVariant.Neutral, label: 'category.other' },
}

export const URGENCY_BADGES: Record<Urgency, BadgeSpec> = {
  [Urgency.Low]: { variant: BadgeVariant.Neutral, label: 'urgency.low' },
  [Urgency.Normal]: { variant: BadgeVariant.Info, label: 'urgency.normal' },
  [Urgency.High]: { variant: BadgeVariant.Warning, label: 'urgency.high' },
}

export const RUN_STATUS_BADGES: Record<RunStatus, BadgeSpec> = {
  [RunStatus.Queued]: { variant: BadgeVariant.Neutral, label: 'run.queued' },
  [RunStatus.Running]: { variant: BadgeVariant.Info, label: 'run.running' },
  [RunStatus.Completed]: { variant: BadgeVariant.Success, label: 'run.completed' },
  [RunStatus.Escalated]: { variant: BadgeVariant.Warning, label: 'run.escalated' },
  [RunStatus.Failed]: { variant: BadgeVariant.Danger, label: 'run.failed' },
}

export const DRAFT_STATUS_BADGES: Record<DraftStatus, BadgeSpec> = {
  [DraftStatus.Pending]: { variant: BadgeVariant.Warning, label: 'draft.pending' },
  [DraftStatus.Approved]: { variant: BadgeVariant.Success, label: 'draft.approved' },
  [DraftStatus.Edited]: { variant: BadgeVariant.Success, label: 'draft.edited' },
  [DraftStatus.Rejected]: { variant: BadgeVariant.Neutral, label: 'draft.rejected' },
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
  classify: 'step.classify',
  act: 'step.act',
  search_knowledge_base: 'step.tool.search_knowledge_base',
  check_calendar: 'step.tool.check_calendar',
  lookup_order: 'step.tool.lookup_order',
  escalate_to_human: 'step.tool.escalate_to_human',
}
