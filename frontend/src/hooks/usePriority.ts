import { useCallback, useMemo } from 'react'

import type { PrioritySettingsView } from '@generated/openapi'
import { fetchPriority } from '@requests/priority.requests'

import { useRefreshable } from './useRefreshable'

const NONE: PrioritySettingsView = { rules: [], levels: [] }

export const usePriority = () => {
  const load = useCallback(async (signal?: AbortSignal) => fetchPriority(signal), [])
  const { data, error, isLoaded, refresh } = useRefreshable(load, NONE)
  return useMemo(
    () => ({ rules: data.rules, levels: data.levels, error, isLoaded, refresh }),
    [data, error, isLoaded, refresh],
  )
}
