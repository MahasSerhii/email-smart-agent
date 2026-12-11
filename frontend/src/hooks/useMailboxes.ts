import { useCallback, useMemo } from 'react'

import type { MailboxView } from '@generated/openapi'
import { fetchMailboxes } from '@requests/mailboxes.requests'

import { useRefreshable } from './useRefreshable'

const NONE: MailboxView[] = []

export const useMailboxes = () => {
  const load = useCallback(
    async (signal?: AbortSignal) => (await fetchMailboxes(signal)).mailboxes,
    [],
  )
  const { data, error, isLoaded, refresh } = useRefreshable(load, NONE)
  const active = useMemo(() => data.filter((item) => item.enabled), [data])
  return useMemo(
    () => ({ mailboxes: data, active, error, isLoaded, refresh }),
    [data, active, error, isLoaded, refresh],
  )
}
