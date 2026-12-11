import { useCallback, useEffect, useMemo, useState } from 'react'

import { POLL_INTERVAL_MS } from '@constants/app.constants'
import type { EmailSummary } from '@generated/openapi'
import { fetchEmails, type EmailQuery } from '@requests/emails.requests'
import { hasRunInProgress } from '@utils/run-state'
import { toError } from '@utils/to-error'

import { usePolling } from './usePolling'

export const useEmailList = (query: EmailQuery) => {
  const [emails, setEmails] = useState<EmailSummary[]>([])
  const [error, setError] = useState<Error | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const list = await fetchEmails(query, signal)
        setEmails(list.emails)
        setError(null)
      } catch (caught) {
        if (!signal?.aborted) setError(toError(caught))
      } finally {
        setIsLoaded(true)
      }
    },
    [query],
  )

  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [refresh])

  const poll = useCallback(() => refresh(), [refresh])
  usePolling(poll, hasRunInProgress(emails), POLL_INTERVAL_MS)

  return useMemo(
    () => ({ emails, error, isLoaded, refresh: poll }),
    [emails, error, isLoaded, poll],
  )
}
