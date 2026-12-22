import { useEffect, useMemo, useState } from 'react'

import { AUTOSAVE_DELAY_MS } from '@constants/app.constants'
import { isDraftChanged } from '@utils/draft-text'

export enum AutosaveState {
  Idle = 'idle',
  Saving = 'saving',
  Saved = 'saved',
  Failed = 'failed',
}

export type DraftAutosaveOptions = {
  value: string
  saved: string
  onSave: (body: string) => Promise<void>
  delayMs?: number
}

export const useDraftAutosave = ({
  value,
  saved,
  onSave,
  delayMs = AUTOSAVE_DELAY_MS,
}: DraftAutosaveOptions) => {
  const [savedValue, setSavedValue] = useState(saved)
  const [state, setState] = useState(AutosaveState.Idle)
  const isUnsaved = value.trim() !== '' && isDraftChanged(savedValue, value)

  useEffect(() => {
    if (!isUnsaved) return undefined
    const timer = window.setTimeout(async () => {
      setState(AutosaveState.Saving)
      try {
        await onSave(value)
        setSavedValue(value)
        setState(AutosaveState.Saved)
      } catch {
        setState(AutosaveState.Failed)
      }
    }, delayMs)
    return () => window.clearTimeout(timer)
  }, [isUnsaved, value, onSave, delayMs])

  useEffect(() => {
    if (!isUnsaved) return undefined
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isUnsaved])

  return useMemo(() => ({ state, isUnsaved }), [state, isUnsaved])
}
