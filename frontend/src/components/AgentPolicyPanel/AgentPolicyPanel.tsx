'use client'

import { Show, STACK, TEXT_MUTED } from '@design-system'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useAgentPolicy } from '@hooks/useAgentPolicy'

import { PolicyForm } from './PolicyForm'

export const AgentPolicyPanel = () => {
  const { t } = useI18n()
  const { policy, isLoaded, error, save } = useAgentPolicy()

  return (
    <section className={STACK}>
      <p className={TEXT_MUTED}>{t('policy.hint')}</p>
      <Show when={isLoaded}>
        <PolicyForm
          key={JSON.stringify(policy)}
          initial={policy}
          isSaving={save.isPending}
          onSave={save.run}
        />
      </Show>
      <ErrorNotice error={error ?? save.error} />
    </section>
  )
}
