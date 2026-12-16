import { useCallback, useEffect, useMemo, useState } from 'react'

import type { SourceDetailView } from '@generated/openapi'
import { fetchSourceDetail, saveSource } from '@requests/sources.requests'
import { toError } from '@utils/to-error'

import { useAsyncAction } from './useAsyncAction'

export const useSourceEditor = (id: string, onSaved: () => Promise<void>) => {
  const [detail, setDetail] = useState<SourceDetailView | null>(null)
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [name, setName] = useState('')
  const [text, setText] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetchSourceDetail(id, controller.signal)
      .then((loaded) => {
        setDetail(loaded)
        setName(loaded.name)
        setText(loaded.text)
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) setLoadError(toError(caught))
      })
    return () => controller.abort()
  }, [id])

  const save = useCallback(async () => {
    const saved = await saveSource(id, name.trim(), text.trim())
    setDetail(saved)
    setName(saved.name)
    setText(saved.text)
    await onSaved()
  }, [id, name, text, onSaved])
  const saveAction = useAsyncAction(save)
  const reset = useCallback(() => {
    setName(detail?.name ?? '')
    setText(detail?.text ?? '')
  }, [detail])

  const isDirty = detail !== null && (name.trim() !== detail.name || text.trim() !== detail.text)
  const isValid = name.trim().length > 0 && text.trim().length > 0
  return useMemo(
    () => ({
      isLoaded: detail !== null,
      name,
      text,
      setName,
      setText,
      isDirty,
      isValid,
      reset,
      save: saveAction,
      error: loadError ?? saveAction.error,
    }),
    [detail, name, text, isDirty, isValid, reset, saveAction, loadError],
  )
}
