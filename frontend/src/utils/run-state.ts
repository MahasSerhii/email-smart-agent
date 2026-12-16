import { IN_PROGRESS_RUN_STATUSES } from '@constants/app.constants'
import { DraftStatus, RunStatus } from '@constants/api.enums'
import type { RunStatus as ApiRunStatus, DraftStatus as ApiDraftStatus } from '@generated/openapi'

interface WithRunStatus {
  runStatus: ApiRunStatus | null
}

export const isRunInProgress = (status: ApiRunStatus | null | undefined): boolean =>
  status !== null && status !== undefined && IN_PROGRESS_RUN_STATUSES.includes(status)

export const hasRunInProgress = (emails: readonly WithRunStatus[]): boolean =>
  emails.some((email) => isRunInProgress(email.runStatus))

export const isDraftOpen = (status: ApiDraftStatus | null | undefined): boolean =>
  status === DraftStatus.Pending

export const needsPerson = (status: ApiRunStatus | null | undefined): boolean =>
  status === RunStatus.Escalated || status === RunStatus.Failed

export const isFinishedRun = (status: ApiRunStatus | null | undefined): boolean =>
  status === RunStatus.Completed || status === RunStatus.Escalated || status === RunStatus.Failed
