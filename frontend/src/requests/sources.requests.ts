import { API_ROUTES } from '@constants/api.constants'
import { FILES_FIELD } from '@constants/app.constants'
import type { SourceDetailView, SourceList, SourceView } from '@generated/openapi'
import { zSourceDetailView, zSourceList, zSourceView } from '@generated/openapi/zod.gen'

import { get, patch, post, put, remove } from './http'

export const fetchSources = (signal?: AbortSignal): Promise<SourceList> =>
  get(API_ROUTES.sources, zSourceList, { signal })

export const addSources = (files: File[]): Promise<SourceList> => {
  const body = new FormData()
  files.forEach((file) => body.append(FILES_FIELD, file, file.name))
  return post(API_ROUTES.sources, zSourceList, body)
}

export const setSourceEnabled = (id: string, enabled: boolean): Promise<SourceView> =>
  patch(API_ROUTES.source(id), zSourceView, { enabled })

export const deleteSource = (id: string): Promise<void> => remove(API_ROUTES.source(id))

export const addSourceUrl = (url: string): Promise<SourceView> =>
  post(API_ROUTES.sourceUrl, zSourceView, { url })

export const fetchSourceDetail = (id: string, signal?: AbortSignal): Promise<SourceDetailView> =>
  get(API_ROUTES.source(id), zSourceDetailView, { signal })

export const saveSource = (id: string, name: string, text: string): Promise<SourceDetailView> =>
  put(API_ROUTES.source(id), zSourceDetailView, { name, text })
