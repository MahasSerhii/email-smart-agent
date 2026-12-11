import { useCallback, useMemo } from 'react'

import type { ScenarioView } from '@generated/openapi'
import { fetchScenarios } from '@requests/scenarios.requests'

import { useRefreshable } from './useRefreshable'

const NONE: ScenarioView[] = []

export const useScenarios = () => {
  const load = useCallback(
    async (signal?: AbortSignal) => (await fetchScenarios(signal)).scenarios,
    [],
  )
  const { data, error, isLoaded, refresh } = useRefreshable(load, NONE)
  return useMemo(
    () => ({ scenarios: data, error, isLoaded, refresh }),
    [data, error, isLoaded, refresh],
  )
}
