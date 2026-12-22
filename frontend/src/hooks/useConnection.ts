import { useCallback, useMemo, useState } from 'react'

import { useMailActivity } from '@contexts/MailActivityContext'
import type { SyncRequest, SyncResultView } from '@generated/openapi'
import { syncMailbox } from '@requests/connections.requests'

import { useSyncLimitToast } from './useSyncLimitToast'

import { useAsyncAction } from './useAsyncAction'

export const useConnection = (mailboxId: string, onChanged: () => Promise<void>) => {
  const { track } = useMailActivity()
  const notifyLimit = useSyncLimitToast()
  const [synced, setSynced] = useState<SyncResultView | null>(null)
  const sync = useCallback(
    async (period?: SyncRequest) => {
      setSynced(null)
      try {
        const result = await track(syncMailbox(mailboxId, period))
        setSynced(result)
        notifyLimit([result])
      } finally {
        await onChanged()
      }
    },
    [mailboxId, onChanged, track, notifyLimit],
  )

  const syncAction = useAsyncAction(sync)

  return useMemo(
    () => ({ sync: syncAction, synced, error: syncAction.error, isPending: syncAction.isPending }),
    [syncAction, synced],
  )
}
