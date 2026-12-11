import { useCallback, useMemo } from 'react'

import type { CommentView } from '@generated/openapi'
import { addComment, deleteComment, editComment, fetchComments } from '@requests/comments.requests'

import { useAsyncAction } from './useAsyncAction'
import { useRefreshable } from './useRefreshable'

const NONE: CommentView[] = []

export const useEmailComments = (emailId: string, onChanged: () => Promise<void>) => {
  const load = useCallback(
    async (signal?: AbortSignal) => (await fetchComments(emailId, signal)).comments,
    [emailId],
  )
  const { data, error, refresh } = useRefreshable(load, NONE)
  const changed = useCallback(async () => {
    await refresh()
    await onChanged()
  }, [refresh, onChanged])

  const add = useCallback(
    async (body: string) => {
      await addComment(emailId, body)
      await changed()
    },
    [emailId, changed],
  )
  const edit = useCallback(
    async (id: string, body: string) => {
      await editComment(id, body)
      await changed()
    },
    [changed],
  )
  const remove = useCallback(
    async (id: string) => {
      await deleteComment(id)
      await changed()
    },
    [changed],
  )
  const addAction = useAsyncAction(add)
  const editAction = useAsyncAction(edit)
  const removeAction = useAsyncAction(remove)
  const failure = error ?? addAction.error ?? editAction.error ?? removeAction.error
  return useMemo(
    () => ({
      comments: data,
      add: addAction,
      edit: editAction,
      remove: removeAction,
      error: failure,
    }),
    [data, addAction, editAction, removeAction, failure],
  )
}
