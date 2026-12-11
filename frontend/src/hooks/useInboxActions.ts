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

import { useAsyncAction } from './useAsyncAction'

export interface InboxActionsOptions {
  onCreated: (emailIds: string[]) => Promise<void>
  onRemoved: (emailId: string | null) => Promise<void>
  onChanged: () => Promise<void>
}

export const useInboxActions = ({ onCreated, onRemoved, onChanged }: InboxActionsOptions) => {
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
  const loadDemo = useCallback(
    async () => onCreated((await loadDemoEmails()).emailIds),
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

  const submitAction = useAsyncAction(submit)
  const uploadAction = useAsyncAction(upload)
  const demoAction = useAsyncAction(loadDemo)
  const removeAction = useAsyncAction(remove)
  const trashAction = useAsyncAction(trash)
  const restoreAction = useAsyncAction(restore)
  const emptyAction = useAsyncAction(clearTrash)
  const flagAction = useAsyncAction(flag)

  const error =
    submitAction.error ??
    uploadAction.error ??
    demoAction.error ??
    removeAction.error ??
    trashAction.error ??
    restoreAction.error ??
    emptyAction.error ??
    flagAction.error
  return useMemo(
    () => ({
      submit: submitAction,
      upload: uploadAction,
      demo: demoAction,
      remove: removeAction,
      trash: trashAction,
      restore: restoreAction,
      emptyTrash: emptyAction,
      flag: flagAction,
      error,
    }),
    [
      submitAction,
      uploadAction,
      demoAction,
      removeAction,
      trashAction,
      restoreAction,
      emptyAction,
      flagAction,
      error,
    ],
  )
}
