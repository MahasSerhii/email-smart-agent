import { useCallback, useMemo } from 'react'

import { addAttachments, deleteAttachment } from '@requests/attachments.requests'

import { useAsyncAction } from './useAsyncAction'

export const useAttachments = (emailId: string, onChanged: () => Promise<void>) => {
  const add = useCallback(
    async (files: File[]) => {
      await addAttachments(emailId, files)
      await onChanged()
    },
    [emailId, onChanged],
  )
  const remove = useCallback(
    async (attachmentId: string) => {
      await deleteAttachment(attachmentId)
      await onChanged()
    },
    [onChanged],
  )
  const addAction = useAsyncAction(add)
  const removeAction = useAsyncAction(remove)
  const error = addAction.error ?? removeAction.error
  return useMemo(
    () => ({ add: addAction, remove: removeAction, error }),
    [addAction, removeAction, error],
  )
}
