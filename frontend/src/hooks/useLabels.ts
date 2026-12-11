import { useCallback, useMemo } from 'react'

import type { LabelView } from '@generated/openapi'
import { fetchLabels } from '@requests/labels.requests'

import { useRefreshable } from './useRefreshable'

const NONE: LabelView[] = []

export const useLabels = () => {
  const load = useCallback(async (signal?: AbortSignal) => (await fetchLabels(signal)).labels, [])
  const { data, error, isLoaded, refresh } = useRefreshable(load, NONE)
  return useMemo(
    () => ({ labels: data, error, isLoaded, refresh }),
    [data, error, isLoaded, refresh],
  )
}
