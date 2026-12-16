import { useCallback, useMemo } from 'react'

import type { ReplyRulesView } from '@generated/openapi'
import { fetchReplyRules, saveReplyRules } from '@requests/reply-rules.requests'

import { useAsyncAction } from './useAsyncAction'
import { useRefreshable } from './useRefreshable'

const DEFAULT_RULES: ReplyRulesView = { requireData: true, holdingReply: true }

export const useReplyRules = () => {
  const load = useCallback((signal?: AbortSignal) => fetchReplyRules(signal), [])
  const { data, error, isLoaded, refresh } = useRefreshable<ReplyRulesView>(load, DEFAULT_RULES)
  const change = useCallback(
    async (patch: Partial<ReplyRulesView>) => {
      await saveReplyRules({ ...data, ...patch })
      await refresh()
    },
    [data, refresh],
  )
  const action = useAsyncAction(change)
  return useMemo(
    () => ({ rules: data, error, isLoaded, isBusy: action.isPending, change: action }),
    [data, error, isLoaded, action],
  )
}
