import { useCallback, useMemo } from 'react'

import {
  createEmail,
  deleteEmail,
  emptyTrash,
  loadDemoEmails,
  restoreEmail,
  trashEmail,
  updateEmailFlags,
  uploadEmail,
  type EmailFlags,
  type NewEmail,
  type RunOptions,
} from '@requests/emails.requests'

import { applyBulk } from '@requests/bulk.requests'
import type { BulkAction } from '@constants/bulk.constants'

import { useAsyncAction } from './useAsyncAction'

export interface InboxActionsOptions {
  onCreated: (emailIds: string[]) => Promise<void>
  onRemoved: (emailId: string | null) => Promise<void>
  onChanged: () => Promise<void>
  onDemoLoaded?: () => Promise<void>
}

export const useInboxActions = ({
  onCreated,
  onRemoved,
  onChanged,
  onDemoLoaded,
}: InboxActionsOptions) => {
  const submit = useCallback(
    async (email: NewEmail, onDone: () => void) => {
      await onCreated((await createEmail(email)).emailIds)
      onDone()
    },
    [onCreated],
  )
  const upload = useCallback(
    async (file: File, options: RunOptions) =>
      onCreated((await uploadEmail(file, options)).emailIds),
    [onCreated],
  )
  const remove = useCallback(
    async (emailId: string) => {
      await deleteEmail(emailId)
      await onRemoved(emailId)
    },
    [onRemoved],
  )
  const trash = useCallback(
    async (emailId: string) => {
      await trashEmail(emailId)
      await onRemoved(emailId)
    },
    [onRemoved],
  )
  const restore = useCallback(
    async (emailId: string) => {
      await restoreEmail(emailId)
      await onRemoved(emailId)
    },
    [onRemoved],
  )
  const clearTrash = useCallback(async () => {
    await emptyTrash()
    await onRemoved(null)
  }, [onRemoved])
  const flag = useCallback(
    async (emailId: string, flags: EmailFlags) => {
      await updateEmailFlags(emailId, flags)
      await onChanged()
    },
    [onChanged],
  )
  const bulk = useCallback(
    async (emailIds: string[], action: BulkAction) => {
      await Promise.all(emailIds.map((emailId) => applyBulk(emailId, action)))
      await onRemoved(null)
    },
    [onRemoved],
  )

  const loadDemo = useCallback(async () => {
    await loadDemoEmails()
    await Promise.all([onChanged(), onDemoLoaded?.()])
  }, [onChanged, onDemoLoaded])

  const submitAction = useAsyncAction(submit)
  const uploadAction = useAsyncAction(upload)
  const removeAction = useAsyncAction(remove)
  const trashAction = useAsyncAction(trash)
  const restoreAction = useAsyncAction(restore)
  const emptyAction = useAsyncAction(clearTrash)
  const flagAction = useAsyncAction(flag)
  const bulkAction = useAsyncAction(bulk)
  const demoAction = useAsyncAction(loadDemo)

  const error =
    submitAction.error ??
    uploadAction.error ??
    removeAction.error ??
    trashAction.error ??
    restoreAction.error ??
    emptyAction.error ??
    flagAction.error ??
    bulkAction.error ??
    demoAction.error
  return useMemo(
    () => ({
      submit: submitAction,
      upload: uploadAction,
      remove: removeAction,
      trash: trashAction,
      restore: restoreAction,
      emptyTrash: emptyAction,
      flag: flagAction,
      bulk: bulkAction,
      loadDemo: demoAction,
      error,
    }),
    [
      submitAction,
      uploadAction,
      removeAction,
      trashAction,
      restoreAction,
      emptyAction,
      flagAction,
      bulkAction,
      demoAction,
      error,
    ],
  )
}
