'use client'

import { useCallback, useMemo, useState } from 'react'

import { Button, ButtonSize, ButtonVariant, Modal, ModalSize, Show, STACK } from '@design-system'
import { TAB_ROW } from '@design-system/styles/manage.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { TemplateKind } from '@constants/api.enums'
import { DEFAULT_INSTRUCTION_MAX, DEFAULT_TONE_GUIDE_MAX } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MetaResponse } from '@generated/openapi'
import { useAsyncAction } from '@hooks/useAsyncAction'
import { useCrudActions } from '@hooks/useCrudActions'
import type { useLabels } from '@hooks/useLabels'
import type { useMailboxes } from '@hooks/useMailboxes'
import type { useModels } from '@hooks/useModels'
import type { useBadgeSettings } from '@hooks/useBadgeSettings'
import type { useSources } from '@hooks/useSources'
import type { useScenarios } from '@hooks/useScenarios'
import type { useTemplates } from '@hooks/useTemplates'
import { createLabel, deleteLabel, updateLabel } from '@requests/labels.requests'
import { createScenario, deleteScenario, updateScenario } from '@requests/scenarios.requests'
import {
  clearDefaultTemplate,
  createTemplate,
  deleteTemplate,
  setDefaultTemplate,
  updateTemplate,
} from '@requests/templates.requests'

import { AgentPolicyPanel } from '@components/AgentPolicyPanel/AgentPolicyPanel'
import { ActivityPanel } from '@components/ActivityPanel/ActivityPanel'
import { AccountPanel } from '@components/AccountPanel/AccountPanel'
import { ModelsPanel } from '@components/ModelsPanel/ModelsPanel'
import { PriorityManager } from '@components/PriorityManager/PriorityManager'
import { BadgesPanel } from '@components/BadgesPanel/BadgesPanel'
import { ReplyRulesPanel } from '@components/ReplyRulesPanel/ReplyRulesPanel'
import { SourcesPanel } from '@components/SourcesPanel/SourcesPanel'
import { ScenarioManager } from '@components/ScenarioManager/ScenarioManager'
import { LabelManager } from './LabelManager'
import { TemplateManager } from './TemplateManager'

enum ManageTab {
  Tones = 'tones',
  Instructions = 'instructions',
  Labels = 'labels',
  Account = 'account',
  Scenarios = 'scenarios',
  Models = 'models',
  Priority = 'priority',
  Sources = 'sources',
  Badges = 'badges',
  Rules = 'rules',
  Activity = 'activity',
  Policy = 'policy',
}

const TABS = [
  { id: ManageTab.Tones, label: 'manage.tab.tones' },
  { id: ManageTab.Instructions, label: 'manage.tab.instructions' },
  { id: ManageTab.Labels, label: 'manage.tab.labels' },
  { id: ManageTab.Account, label: 'manage.tab.account' },
  { id: ManageTab.Scenarios, label: 'manage.tab.scenarios' },
  { id: ManageTab.Priority, label: 'manage.tab.priority' },
  { id: ManageTab.Sources, label: 'manage.tab.sources' },
  { id: ManageTab.Badges, label: 'manage.tab.badges' },
  { id: ManageTab.Policy, label: 'manage.tab.policy' },
  { id: ManageTab.Rules, label: 'manage.tab.rules' },
  { id: ManageTab.Models, label: 'manage.tab.models' },
  { id: ManageTab.Activity, label: 'manage.tab.activity' },
] as const

const TEMPLATE_API = { create: createTemplate, update: updateTemplate, remove: deleteTemplate }
const SCENARIO_API = { create: createScenario, update: updateScenario, remove: deleteScenario }
const LABEL_API = { create: createLabel, update: updateLabel, remove: deleteLabel }

export type ManageDialogProps = {
  open: boolean
  meta: MetaResponse | null
  templates: ReturnType<typeof useTemplates>
  mailboxes: ReturnType<typeof useMailboxes>
  labels: ReturnType<typeof useLabels>
  scenarios: ReturnType<typeof useScenarios>
  models: ReturnType<typeof useModels>
  sources: ReturnType<typeof useSources>
  badges: ReturnType<typeof useBadgeSettings>
  onOpenEmail: (emailId: string) => void
  onClose: () => void
}

export const ManageDialog = ({
  open,
  meta,
  templates,
  mailboxes,
  labels,
  scenarios,
  models,
  sources,
  badges,
  onOpenEmail,
  onClose,
}: ManageDialogProps) => {
  const { t } = useI18n()
  const [tab, setTab] = useState(ManageTab.Tones)
  const templateActions = useCrudActions(TEMPLATE_API, templates.refresh)
  const { refresh: refreshTemplates } = templates
  const changeDefault = useCallback(
    async (id: string, value: boolean) => {
      await (value ? setDefaultTemplate(id) : clearDefaultTemplate(id))
      await refreshTemplates()
    },
    [refreshTemplates],
  )
  const defaultAction = useAsyncAction(changeDefault)
  const labelActions = useCrudActions(LABEL_API, labels.refresh)
  const scenarioActions = useCrudActions(SCENARIO_API, scenarios.refresh)
  const error =
    [templateActions.error, defaultAction.error, labelActions.error, scenarioActions.error].find(
      Boolean,
    ) ?? null
  const references = useMemo(
    () => ({
      sources: sources.sources.map((item) => item.name),
      tones: templates.activeTones.map((item) => item.name),
      labels: labels.labels,
    }),
    [sources.sources, templates.activeTones, labels.labels],
  )
  const openEmail = useCallback(
    (emailId: string) => {
      onClose()
      onOpenEmail(emailId)
    },
    [onClose, onOpenEmail],
  )
  const select = useCallback((next: ManageTab) => () => setTab(next), [])

  return (
    <Modal
      open={open}
      title={t('manage.title')}
      closeLabel={t('manage.close')}
      onClose={onClose}
      size={ModalSize.Lg}
    >
      <div className={STACK}>
        <div className={TAB_ROW} role="tablist">
          {TABS.map((item) => (
            <Button
              key={item.id}
              role="tab"
              aria-selected={tab === item.id}
              size={ButtonSize.Sm}
              variant={tab === item.id ? ButtonVariant.Primary : ButtonVariant.Outline}
              onClick={select(item.id)}
            >
              {t(item.label)}
            </Button>
          ))}
        </div>
        <Show when={tab === ManageTab.Tones}>
          <TemplateManager
            kind={TemplateKind.Tone}
            items={templates.tones}
            contentMax={meta?.toneGuideMaxLength ?? DEFAULT_TONE_GUIDE_MAX}
            nameMax={meta?.nameMaxLength}
            actions={templateActions}
            onSetDefault={defaultAction.run}
            busyDefault={defaultAction.isPending}
          />
        </Show>
        <Show when={tab === ManageTab.Instructions}>
          <TemplateManager
            kind={TemplateKind.Instruction}
            items={templates.instructions}
            contentMax={meta?.instructionMaxLength ?? DEFAULT_INSTRUCTION_MAX}
            references={references}
            nameMax={meta?.nameMaxLength}
            actions={templateActions}
            onSetDefault={defaultAction.run}
            busyDefault={defaultAction.isPending}
          />
        </Show>
        <Show when={tab === ManageTab.Labels}>
          <LabelManager
            items={labels.labels}
            nameMax={meta?.nameMaxLength}
            actions={labelActions}
          />
        </Show>
        <Show when={tab === ManageTab.Account}>
          <AccountPanel mailboxes={mailboxes.active} />
        </Show>
        <Show when={tab === ManageTab.Scenarios}>
          <ScenarioManager
            items={scenarios.scenarios}
            mailboxes={mailboxes.mailboxes}
            nameMax={meta?.nameMaxLength}
            actions={scenarioActions}
          />
        </Show>
        <Show when={tab === ManageTab.Priority}>
          <PriorityManager nameMax={meta?.nameMaxLength} />
        </Show>
        <Show when={tab === ManageTab.Badges}>
          <BadgesPanel state={badges} />
        </Show>
        <Show when={tab === ManageTab.Policy}>
          <AgentPolicyPanel />
        </Show>
        <Show when={tab === ManageTab.Rules}>
          <ReplyRulesPanel />
        </Show>
        <Show when={tab === ManageTab.Sources}>
          <SourcesPanel state={sources} />
        </Show>
        <Show when={tab === ManageTab.Activity}>
          <ActivityPanel onOpenEmail={openEmail} />
        </Show>
        <Show when={tab === ManageTab.Models}>
          <ModelsPanel state={models} />
        </Show>
      </div>
      <ErrorNotice error={error ?? models.action.error ?? sources.error} />
    </Modal>
  )
}
