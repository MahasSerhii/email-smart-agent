import { API_ROUTES } from '@constants/api.constants'
import type {
  LabelColor,
  PriorityLevelView,
  PriorityRuleKind,
  PriorityRuleView,
  PrioritySettingsView,
} from '@generated/openapi'
import {
  zPriorityLevelView,
  zPriorityRuleView,
  zPrioritySettingsView,
} from '@generated/openapi/zod.gen'

import { get, patch, post, remove } from './http'

export interface RuleInput {
  kind: PriorityRuleKind
  name: string
  score: number
  keywords: string[]
  enabled: boolean
}

export interface LevelInput {
  name: string
  color: LabelColor
  minScore: number
}

export const fetchPriority = (signal?: AbortSignal): Promise<PrioritySettingsView> =>
  get(API_ROUTES.priority, zPrioritySettingsView, { signal })

export const createRule = (input: RuleInput): Promise<PriorityRuleView> =>
  post(API_ROUTES.priorityRules, zPriorityRuleView, input)

export const updateRule = (id: string, changes: Partial<RuleInput>): Promise<PriorityRuleView> =>
  patch(API_ROUTES.priorityRule(id), zPriorityRuleView, changes)

export const deleteRule = (id: string): Promise<void> => remove(API_ROUTES.priorityRule(id))

export const createLevel = (input: LevelInput): Promise<PriorityLevelView> =>
  post(API_ROUTES.priorityLevels, zPriorityLevelView, input)

export const updateLevel = (id: string, changes: Partial<LevelInput>): Promise<PriorityLevelView> =>
  patch(API_ROUTES.priorityLevel(id), zPriorityLevelView, changes)

export const deleteLevel = (id: string): Promise<void> => remove(API_ROUTES.priorityLevel(id))
