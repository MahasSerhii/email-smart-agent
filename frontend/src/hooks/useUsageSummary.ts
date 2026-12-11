import { useMemo } from 'react'

import type { UsageSummary } from '@generated/openapi'

import { fetchUsageSummary } from '@requests/usage.requests'

import { useRemoteData } from './useRemoteData'

export interface UsageSummaryState {
  summary: UsageSummary | null
  loading: boolean
  error: Error | null
}

export const useUsageSummary = (enabled: boolean): UsageSummaryState => {
  const { data, loading, error } = useRemoteData(fetchUsageSummary, enabled)
  return useMemo(() => ({ summary: data, loading, error }), [data, loading, error])
}
