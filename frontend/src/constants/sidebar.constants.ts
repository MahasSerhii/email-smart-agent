import type { ComponentType, SVGProps } from 'react'

import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  InboxIcon,
  LoaderIcon,
  MailsIcon,
  SpamIcon,
  StarIcon,
  TrashIcon,
  XCircleIcon,
} from '@design-system'

import { EmailStatus, EmailView } from '@constants/api.enums'
import type { OverviewView } from '@generated/openapi'
import type { MessageKey } from '@locales'

export type SidebarIcon = ComponentType<SVGProps<SVGSVGElement>>

export const VIEW_ICONS: Record<EmailView, SidebarIcon> = {
  [EmailView.All]: MailsIcon,
  [EmailView.Inbox]: InboxIcon,
  [EmailView.Important]: StarIcon,
  [EmailView.Spam]: SpamIcon,
  [EmailView.Trash]: TrashIcon,
}

export interface StatusItem {
  status: EmailStatus
  label: MessageKey
  count: keyof Pick<
    OverviewView,
    'awaitingReview' | 'approved' | 'rejected' | 'escalated' | 'processing' | 'failed'
  >
  icon: SidebarIcon
}

export const STATUS_ITEMS: StatusItem[] = [
  {
    status: EmailStatus.AwaitingReview,
    label: 'overview.awaitingReview',
    count: 'awaitingReview',
    icon: ClockIcon,
  },
  {
    status: EmailStatus.Approved,
    label: 'overview.approved',
    count: 'approved',
    icon: CheckCircleIcon,
  },
  {
    status: EmailStatus.Rejected,
    label: 'overview.rejected',
    count: 'rejected',
    icon: XCircleIcon,
  },
  {
    status: EmailStatus.Escalated,
    label: 'overview.escalated',
    count: 'escalated',
    icon: AlertTriangleIcon,
  },
  {
    status: EmailStatus.Processing,
    label: 'overview.processing',
    count: 'processing',
    icon: LoaderIcon,
  },
  { status: EmailStatus.Failed, label: 'overview.failed', count: 'failed', icon: AlertCircleIcon },
]

export const STATUS_LABELS = Object.fromEntries(
  STATUS_ITEMS.map((item) => [item.status, item.label]),
) as Record<EmailStatus, MessageKey>
