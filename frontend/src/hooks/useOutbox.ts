import { useMemo } from 'react'

import type { OutboxItem } from '@generated/openapi'

import { fetchOutbox } from '@requests/meta.requests'

import { useRemoteData } from './useRemoteData'

export interface OutboxState {
  items: OutboxItem[]
  loading: boolean
  error: Error | null
}

export const useOutbox = (enabled: boolean): OutboxState => {
  const { data, loading, error } = useRemoteData(fetchOutbox, enabled)
  return useMemo(() => ({ items: data?.items ?? [], loading, error }), [data, loading, error])
}
