import { useCallback, useEffect, useMemo, useState } from 'react'

import { POLL_INTERVAL_MS } from '@constants/app.constants'
import type { EmailDetail } from '@generated/openapi'
import { fetchEmail } from '@requests/emails.requests'
import { isRunInProgress } from '@utils/run-state'
import { toError } from '@utils/to-error'

import { usePolling } from './usePolling'

export const useEmailDetail = (emailId: string | null) => {
  const [detail, setDetail] = useState<EmailDetail | null>(null)
  const [error, setError] = useState<Error | null>(null)

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      if (emailId === null) return
      try {
        setDetail(await fetchEmail(emailId, signal))
        setError(null)
      } catch (caught) {
        if (!signal?.aborted) setError(toError(caught))
      }
    },
    [emailId],
  )

  useEffect(() => {
    setDetail(null)
    setError(null)
    if (emailId === null) return undefined
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [emailId, refresh])

  const poll = useCallback(() => refresh(), [refresh])
  const inProgress = isRunInProgress(detail?.run?.status ?? detail?.email.runStatus)
  usePolling(poll, inProgress, POLL_INTERVAL_MS)

  return useMemo(() => ({ detail, error, refresh: poll }), [detail, error, poll])
}
