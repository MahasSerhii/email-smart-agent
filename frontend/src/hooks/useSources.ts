import { useCallback, useMemo } from 'react'

import type { SourceList } from '@generated/openapi'
import {
  addSources,
  addSourceUrl,
  deleteSource,
  fetchSources,
  setSourceEnabled,
} from '@requests/sources.requests'

import { useAsyncAction } from './useAsyncAction'
import { useRefreshable } from './useRefreshable'

const EMPTY: SourceList = { sources: [] }

export const useSources = () => {
  const load = useCallback((signal?: AbortSignal) => fetchSources(signal), [])
  const { data, error, isLoaded, refresh } = useRefreshable<SourceList>(load, EMPTY)
  const add = useCallback(
    async (files: File[], onAdded: () => void) => {
      await addSources(files)
      await refresh()
      onAdded()
    },
    [refresh],
  )
  const addUrl = useCallback(
    async (url: string, onAdded: (id: string) => void) => {
      const created = await addSourceUrl(url)
      await refresh()
      onAdded(created.id)
    },
    [refresh],
  )
  const toggle = useCallback(
    async (id: string, enabled: boolean) => {
      await setSourceEnabled(id, enabled)
      await refresh()
    },
    [refresh],
  )
  const remove = useCallback(
    async (id: string) => {
      await deleteSource(id)
      await refresh()
    },
    [refresh],
  )
  const addAction = useAsyncAction(add)
  const addUrlAction = useAsyncAction(addUrl)
  const toggleAction = useAsyncAction(toggle)
  const removeAction = useAsyncAction(remove)
  const actionError =
    addAction.error ?? addUrlAction.error ?? toggleAction.error ?? removeAction.error
  const isBusy =
    addAction.isPending ||
    addUrlAction.isPending ||
    toggleAction.isPending ||
    removeAction.isPending
  const sources = data.sources
  return useMemo(
    () => ({
      sources,
      error: error ?? actionError,
      isLoaded,
      isBusy,
      refresh,
      add: addAction,
      addUrl: addUrlAction,
      toggle: toggleAction,
      remove: removeAction,
    }),
    [
      sources,
      error,
      actionError,
      isLoaded,
      isBusy,
      refresh,
      addAction,
      addUrlAction,
      toggleAction,
      removeAction,
    ],
  )
}
