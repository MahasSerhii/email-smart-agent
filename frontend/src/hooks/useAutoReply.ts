import { useCallback, useMemo, useState } from 'react'

import type { AutoReplyView } from '@generated/openapi'
import { fetchAutoReply, setAutoReply } from '@requests/auto-reply.requests'

import { useAsyncAction } from './useAsyncAction'
import { useRefreshable } from './useRefreshable'

export const useAutoReply = () => {
  const load = useCallback((signal?: AbortSignal) => fetchAutoReply(signal), [])
  const { data, isLoaded } = useRefreshable<AutoReplyView | null>(load, null)
  const [saved, setSaved] = useState<AutoReplyView | null>(null)
  const change = useCallback(async (enabled: boolean) => {
    setSaved(await setAutoReply(enabled))
  }, [])
  const action = useAsyncAction(change)
  const enabled = (saved ?? data)?.enabled ?? false
  return useMemo(() => ({ enabled, isLoaded, action }), [enabled, isLoaded, action])
}
