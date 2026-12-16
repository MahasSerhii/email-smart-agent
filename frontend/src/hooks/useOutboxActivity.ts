import { useCallback, useMemo, useState } from 'react'

import { OutboxStatus } from '@constants/api.enums'
import { fetchOutbox } from '@requests/meta.requests'

import { usePolling } from './usePolling'

const POLL_MS = 2000

export const useOutboxActivity = (enabled: boolean) => {
  const [queued, setQueued] = useState(0)
  const check = useCallback(async () => {
    try {
      const { items } = await fetchOutbox()
      setQueued(items.filter((item) => item.status === OutboxStatus.Queued).length)
    } catch {
      setQueued(0)
    }
  }, [])
  usePolling(check, enabled, POLL_MS)
  return useMemo(() => ({ isSending: enabled && queued > 0, queued }), [enabled, queued])
}
