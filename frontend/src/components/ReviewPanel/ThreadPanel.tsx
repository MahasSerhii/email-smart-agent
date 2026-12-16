'use client'

import { EmailLabels } from '@components/EmailLabels/EmailLabels'
import type { EmailSummary, LabelView } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'

export type ThreadPanelProps = {
  email: EmailSummary
  labels: LabelView[]
  actions: ReturnType<typeof useInboxActions>
}

export const ThreadPanel = ({ email, labels, actions }: ThreadPanelProps) => (
  <EmailLabels email={email} labels={labels} actions={actions} />
)
