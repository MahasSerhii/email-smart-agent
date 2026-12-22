import { useCallback, useMemo } from 'react'

import { AlertVariant, useToast } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import type { AgentPolicyView } from '@generated/openapi'
import { fetchAgentPolicy, saveAgentPolicy } from '@requests/agent-policy.requests'

import { useAsyncAction } from './useAsyncAction'
import { useRefreshable } from './useRefreshable'

export const EMPTY_POLICY: AgentPolicyView = {
  prompt: '',
  replyLanguage: null,
  signOff: '',
  strictFacts: true,
  rules: { ignoreKeywords: [], ignoreDomains: [], acceptKeywords: [], acceptDomains: [] },
}

export const useAgentPolicy = () => {
  const { t } = useI18n()
  const toast = useToast()
  const load = useCallback((signal?: AbortSignal) => fetchAgentPolicy(signal), [])
  const { data, error, isLoaded, refresh } = useRefreshable<AgentPolicyView>(load, EMPTY_POLICY)
  const save = useCallback(
    async (policy: AgentPolicyView) => {
      await saveAgentPolicy(policy)
      await refresh()
      toast.show(t('policy.saved'), { variant: AlertVariant.Success, key: 'policy.saved' })
    },
    [refresh, toast, t],
  )
  const action = useAsyncAction(save)
  return useMemo(
    () => ({ policy: data, error, isLoaded, save: action }),
    [data, error, isLoaded, action],
  )
}
