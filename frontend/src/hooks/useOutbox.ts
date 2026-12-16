import { useCallback, useMemo, useState } from 'react'

import type { OutboxItem } from '@generated/openapi'

import { fetchOutbox } from '@requests/meta.requests'

import { useRemoteData } from './useRemoteData'

export interface OutboxState {
  items: OutboxItem[]
  loading: boolean
  error: Error | null
  refresh: () => void
}

export const useOutbox = (enabled: boolean): OutboxState => {
  const [version, setVersion] = useState(0)
  const { data, loading, error } = useRemoteData(fetchOutbox, enabled, version)
  const refresh = useCallback(() => setVersion((current) => current + 1), [])
  return useMemo(
    () => ({ items: data?.items ?? [], loading, error, refresh }),
    [data, loading, error, refresh],
  )
}
