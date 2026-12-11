import { useCallback, useEffect, useMemo, useState } from 'react'

import type { EmailSummary, OverviewView } from '@generated/openapi'
import { fetchOverview } from '@requests/overview.requests'
import { toError } from '@utils/to-error'

export const useOverview = (mailboxId: string | null, emails: EmailSummary[]) => {
  const [overview, setOverview] = useState<OverviewView | null>(null)
  const [error, setError] = useState<Error | null>(null)

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setOverview(await fetchOverview(mailboxId, signal))
        setError(null)
      } catch (caught) {
        if (!signal?.aborted) setError(toError(caught))
      }
    },
    [mailboxId],
  )

  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [refresh, emails])

  return useMemo(() => ({ overview, error }), [overview, error])
}
