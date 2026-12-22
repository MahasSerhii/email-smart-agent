import { useCallback } from 'react'

import { AlertVariant, useToast } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import type { SyncResultView } from '@generated/openapi'

export const useSyncLimitToast = () => {
  const { t } = useI18n()
  const toast = useToast()

  return useCallback(
    (results: SyncResultView[]) => {
      if (!results.some((result) => result.limitReached)) return
      const message = t('sync.limitReached')
      toast.show(<p>{message}</p>, { variant: AlertVariant.Warning, key: message })
    },
    [t, toast],
  )
}
