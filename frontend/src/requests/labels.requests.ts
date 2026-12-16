import { API_ROUTES } from '@constants/api.constants'
import type { LabelColor, LabelList, LabelView } from '@generated/openapi'
import { zLabelList, zLabelView } from '@generated/openapi/zod.gen'

import { get, patch, post, remove } from './http'

export interface LabelInput {
  name: string
  color: LabelColor
  showInSidebar?: boolean
  showInList?: boolean
}

export const fetchLabels = (signal?: AbortSignal): Promise<LabelList> =>
  get(API_ROUTES.labels, zLabelList, { signal })

export const createLabel = (input: LabelInput): Promise<LabelView> =>
  post(API_ROUTES.labels, zLabelView, input)

export const updateLabel = (id: string, changes: Partial<LabelInput>): Promise<LabelView> =>
  patch(API_ROUTES.label(id), zLabelView, changes)

export const deleteLabel = (id: string): Promise<void> => remove(API_ROUTES.label(id))
