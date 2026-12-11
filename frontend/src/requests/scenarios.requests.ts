import { API_ROUTES } from '@constants/api.constants'
import type {
  ScenarioList,
  ScenarioRequest,
  ScenarioTestResult,
  ScenarioView,
} from '@generated/openapi'
import { zScenarioList, zScenarioTestResult, zScenarioView } from '@generated/openapi/zod.gen'

import { get, post, put, remove } from './http'

export type ScenarioInput = ScenarioRequest

export const fetchScenarios = (signal?: AbortSignal): Promise<ScenarioList> =>
  get(API_ROUTES.scenarios, zScenarioList, { signal })

export const createScenario = (input: ScenarioInput): Promise<ScenarioView> =>
  post(API_ROUTES.scenarios, zScenarioView, input)

export const updateScenario = (id: string, input: ScenarioInput): Promise<ScenarioView> =>
  put(API_ROUTES.scenario(id), zScenarioView, input)

export const deleteScenario = (id: string): Promise<void> => remove(API_ROUTES.scenario(id))

export const testScenario = (id: string): Promise<ScenarioTestResult> =>
  post(API_ROUTES.scenarioTest(id), zScenarioTestResult, {})
