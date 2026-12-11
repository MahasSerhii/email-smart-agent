import { useCallback, useMemo } from 'react'

import { approveDraft, rejectDraft } from '@requests/drafts.requests'
import { rerunEmail, type RunOptions } from '@requests/emails.requests'

import { useAsyncAction } from './useAsyncAction'

export const useDraftReview = (
  draftId: string | null,
  emailId: string,
  onChanged: () => Promise<void>,
) => {
  const approve = useCallback(
    async (body: string | null) => {
      if (draftId === null) return
      await approveDraft(draftId, body)
      await onChanged()
    },
    [draftId, onChanged],
  )
  const reject = useCallback(
    async (reason: string | null) => {
      if (draftId === null) return
      await rejectDraft(draftId, reason)
      await onChanged()
    },
    [draftId, onChanged],
  )
  const rerun = useCallback(
    async (options: RunOptions) => {
      await rerunEmail(emailId, options)
      await onChanged()
    },
    [emailId, onChanged],
  )

  const approveAction = useAsyncAction(approve)
  const rejectAction = useAsyncAction(reject)
  const rerunAction = useAsyncAction(rerun)
  const error = approveAction.error ?? rejectAction.error ?? rerunAction.error

  return useMemo(
    () => ({ approve: approveAction, reject: rejectAction, rerun: rerunAction, error }),
    [approveAction, rejectAction, rerunAction, error],
  )
}
