import { useCallback, useMemo, useState } from 'react'

import type { ScenarioTestResult } from '@generated/openapi'
import { testScenario } from '@requests/scenarios.requests'

import { useAsyncAction } from './useAsyncAction'

export const useScenarioTest = (scenarioId: string) => {
  const [result, setResult] = useState<ScenarioTestResult | null>(null)
  const run = useCallback(async () => {
    setResult(null)
    setResult(await testScenario(scenarioId))
  }, [scenarioId])
  const action = useAsyncAction(run)
  return useMemo(() => ({ action, result }), [action, result])
}
