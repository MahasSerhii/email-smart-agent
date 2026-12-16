import { useCallback, useMemo } from 'react'

import { BadgeKey } from '@constants/api.enums'
import type { BadgeSettingsView } from '@generated/openapi'
import { fetchBadgeSettings, saveBadgeSettings } from '@requests/badge-settings.requests'

import { useAsyncAction } from './useAsyncAction'
import { useRefreshable } from './useRefreshable'

const EMPTY: BadgeSettingsView = { hidden: [] }
const ALL_KEYS = Object.values(BadgeKey)

const toKeys = (raw: readonly string[]): BadgeKey[] =>
  ALL_KEYS.filter((key) => raw.some((item) => item === key))

export const useBadgeSettings = () => {
  const load = useCallback((signal?: AbortSignal) => fetchBadgeSettings(signal), [])
  const { data, error, isLoaded, refresh } = useRefreshable<BadgeSettingsView>(load, EMPTY)
  const hiddenKeys = useMemo(() => toKeys(data.hidden), [data.hidden])
  const hidden = useMemo(() => new Set<BadgeKey>(hiddenKeys), [hiddenKeys])
  const setVisible = useCallback(
    async (key: BadgeKey, visible: boolean) => {
      const next = visible ? hiddenKeys.filter((item) => item !== key) : [...hiddenKeys, key]
      await saveBadgeSettings(next)
      await refresh()
    },
    [hiddenKeys, refresh],
  )
  const action = useAsyncAction(setVisible)
  return useMemo(
    () => ({ hidden, error, isLoaded, isBusy: action.isPending, setVisible: action }),
    [hidden, error, isLoaded, action],
  )
}
