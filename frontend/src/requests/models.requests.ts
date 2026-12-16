import { API_ROUTES } from '@constants/api.constants'
import type { ModelsView } from '@generated/openapi'
import { zModelsView } from '@generated/openapi/zod.gen'

import { get, put } from './http'

export interface ModelChoiceInput {
  chatModel: string
  visionModel: string
}

export const fetchModels = (signal?: AbortSignal): Promise<ModelsView> =>
  get(API_ROUTES.models, zModelsView, { signal })

export const selectModels = (input: ModelChoiceInput): Promise<ModelsView> =>
  put(API_ROUTES.models, zModelsView, input)
