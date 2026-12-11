import { useEffect, useMemo } from 'react'

import { DictationEngine, DictationState, type DictationLabels } from './speech.types'

export type DictationStatusText = { text: string; isError: boolean }

const STATUS_LABEL: Partial<Record<DictationState, keyof DictationLabels>> = {
  [DictationState.Listening]: 'listening',
  [DictationState.Denied]: 'denied',
  [DictationState.Failed]: 'failed',
}

const ERROR_STATES = new Set([DictationState.Denied, DictationState.Failed])

export const useDictationStatus = (
  engine: DictationEngine | null,
  state: DictationState,
  labels: DictationLabels,
  onStatus?: (status: DictationStatusText | null) => void,
) => {
  const labelKey = STATUS_LABEL[state]
  const status = labelKey ? labels[labelKey] : null
  const isUnsupported = engine === DictationEngine.Unsupported
  const isError = ERROR_STATES.has(state)
  const message = isUnsupported ? labels.unsupported : status

  useEffect(() => {
    onStatus?.(message ? { text: message, isError } : null)
  }, [onStatus, message, isError])

  return useMemo(
    () => ({ status, isUnsupported, isError, isExternal: Boolean(onStatus) }),
    [status, isUnsupported, isError, onStatus],
  )
}
