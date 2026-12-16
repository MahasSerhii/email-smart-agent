import { API_ROUTES } from '@constants/api.constants'
import type { MetaResponse, OutboxItem, OutboxList } from '@generated/openapi'
import { zMetaResponse, zOutboxItem, zOutboxList } from '@generated/openapi/zod.gen'

import { get, post } from './http'

export const fetchMeta = (signal?: AbortSignal): Promise<MetaResponse> =>
  get(API_ROUTES.meta, zMetaResponse, { signal })

export const fetchOutbox = (signal?: AbortSignal): Promise<OutboxList> =>
  get(API_ROUTES.outbox, zOutboxList, { signal })

export const cancelOutbox = (id: string): Promise<OutboxItem> =>
  post(API_ROUTES.outboxCancel(id), zOutboxItem, {})
