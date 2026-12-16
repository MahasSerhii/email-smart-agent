import { useCallback, useMemo, useState } from 'react'

import { useMailActivity } from '@contexts/MailActivityContext'
import type { SyncRequest, SyncResultView } from '@generated/openapi'
import { syncMailbox } from '@requests/connections.requests'

import { useAsyncAction } from './useAsyncAction'

export const useConnection = (mailboxId: string, onChanged: () => Promise<void>) => {
  const { track } = useMailActivity()
  const [synced, setSynced] = useState<SyncResultView | null>(null)
  const sync = useCallback(
    async (period?: SyncRequest) => {
      setSynced(null)
      try {
        setSynced(await track(syncMailbox(mailboxId, period)))
      } finally {
        await onChanged()
      }
    },
    [mailboxId, onChanged, track],
  )

  const syncAction = useAsyncAction(sync)

  return useMemo(
    () => ({ sync: syncAction, synced, error: syncAction.error, isPending: syncAction.isPending }),
    [syncAction, synced],
  )
}
