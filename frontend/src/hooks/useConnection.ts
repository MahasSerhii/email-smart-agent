import { useCallback, useMemo, useState } from 'react'

import type { SyncRequest, SyncResultView } from '@generated/openapi'
import { syncMailbox, testConnection } from '@requests/connections.requests'

import { useAsyncAction } from './useAsyncAction'

export const useConnection = (mailboxId: string, onChanged: () => Promise<void>) => {
  const [synced, setSynced] = useState<SyncResultView | null>(null)
  const [tested, setTested] = useState(false)

  const test = useCallback(async () => {
    setTested(false)
    await testConnection(mailboxId)
    setTested(true)
  }, [mailboxId])
  const sync = useCallback(
    async (period?: SyncRequest) => {
      setSynced(null)
      try {
        setSynced(await syncMailbox(mailboxId, period))
      } finally {
        await onChanged()
      }
    },
    [mailboxId, onChanged],
  )

  const testAction = useAsyncAction(test)
  const syncAction = useAsyncAction(sync)
  const error = [testAction.error, syncAction.error].find(Boolean) ?? null
  const isPending = testAction.isPending || syncAction.isPending

  return useMemo(
    () => ({ test: testAction, sync: syncAction, synced, tested, error, isPending }),
    [testAction, syncAction, synced, tested, error, isPending],
  )
}
