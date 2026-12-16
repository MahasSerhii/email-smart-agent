import { useCallback, useMemo, useState } from 'react'

import type { ModelsView } from '@generated/openapi'
import { fetchModels, selectModels, type ModelChoiceInput } from '@requests/models.requests'

import { useAsyncAction } from './useAsyncAction'
import { useRefreshable } from './useRefreshable'

export const useModels = () => {
  const load = useCallback((signal?: AbortSignal) => fetchModels(signal), [])
  const { data, error, isLoaded, refresh } = useRefreshable<ModelsView | null>(load, null)
  const [saved, setSaved] = useState<ModelsView | null>(null)
  const choose = useCallback(async (input: ModelChoiceInput) => {
    setSaved(await selectModels(input))
  }, [])
  const action = useAsyncAction(choose)
  const current = saved ?? data
  return useMemo(
    () => ({ models: current, error, isLoaded, refresh, action }),
    [current, error, isLoaded, refresh, action],
  )
}
