import { useCallback, useMemo } from 'react'

import { TemplateKind } from '@constants/api.enums'
import type { TemplateView } from '@generated/openapi'
import { fetchTemplates } from '@requests/templates.requests'

import { useRefreshable } from './useRefreshable'

const NONE: TemplateView[] = []

export const useTemplates = () => {
  const load = useCallback(
    async (signal?: AbortSignal) => (await fetchTemplates(signal)).templates,
    [],
  )
  const { data, error, isLoaded, refresh } = useRefreshable(load, NONE)
  const tones = useMemo(() => data.filter((item) => item.kind === TemplateKind.Tone), [data])
  const instructions = useMemo(
    () => data.filter((item) => item.kind === TemplateKind.Instruction),
    [data],
  )
  const activeTones = useMemo(() => tones.filter((item) => item.enabled), [tones])
  const activeInstructions = useMemo(
    () => instructions.filter((item) => item.enabled),
    [instructions],
  )
  return useMemo(
    () => ({ tones, instructions, activeTones, activeInstructions, error, isLoaded, refresh }),
    [tones, instructions, activeTones, activeInstructions, error, isLoaded, refresh],
  )
}
