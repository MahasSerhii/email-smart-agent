import { API_ROUTES } from '@constants/api.constants'
import type { TemplateKind, TemplateList, TemplateView } from '@generated/openapi'
import { zTemplateList, zTemplateView } from '@generated/openapi/zod.gen'

import { get, patch, post, put, remove } from './http'

export interface NewTemplate {
  kind: TemplateKind
  name: string
  content: string
  triggers?: string[]
  labelId?: string | null
  replyText?: string
  replyTextEnabled?: boolean
}

export interface TemplateChanges {
  name?: string
  content?: string
  enabled?: boolean
  triggers?: string[]
  labelId?: string | null
  replyText?: string
  replyTextEnabled?: boolean
}

export const fetchTemplates = (signal?: AbortSignal): Promise<TemplateList> =>
  get(API_ROUTES.templates, zTemplateList, { signal })

export const createTemplate = (template: NewTemplate): Promise<TemplateView> =>
  post(API_ROUTES.templates, zTemplateView, template)

export const updateTemplate = (id: string, changes: TemplateChanges): Promise<TemplateView> =>
  patch(API_ROUTES.template(id), zTemplateView, changes)

export const setDefaultTemplate = (id: string): Promise<TemplateView> =>
  put(API_ROUTES.templateDefault(id), zTemplateView, {})

export const clearDefaultTemplate = (id: string): Promise<void> =>
  remove(API_ROUTES.templateDefault(id))

export const deleteTemplate = (id: string): Promise<void> => remove(API_ROUTES.template(id))
