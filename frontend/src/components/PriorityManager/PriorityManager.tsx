'use client'

import { STACK } from '@design-system'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useCrudActions } from '@hooks/useCrudActions'
import { usePriority } from '@hooks/usePriority'
import {
  createLevel,
  createRule,
  deleteLevel,
  deleteRule,
  updateLevel,
  updateRule,
} from '@requests/priority.requests'

import { PriorityLevels } from './PriorityLevels'
import { PriorityRules } from './PriorityRules'

const RULE_API = { create: createRule, update: updateRule, remove: deleteRule }
const LEVEL_API = { create: createLevel, update: updateLevel, remove: deleteLevel }

export type PriorityManagerProps = { nameMax?: number }

export const PriorityManager = ({ nameMax }: PriorityManagerProps) => {
  const { t } = useI18n()
  const state = usePriority()
  const ruleActions = useCrudActions(RULE_API, state.refresh)
  const levelActions = useCrudActions(LEVEL_API, state.refresh)
  return (
    <div className={STACK}>
      <p className={TEXT_MUTED}>{t('priority.hint')}</p>
      <PriorityRules items={state.rules} nameMax={nameMax} actions={ruleActions} />
      <PriorityLevels items={state.levels} nameMax={nameMax} actions={levelActions} />
      <ErrorNotice error={ruleActions.error ?? levelActions.error ?? state.error} />
    </div>
  )
}
