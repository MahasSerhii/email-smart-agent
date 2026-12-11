import { API_ROUTES } from '@constants/api.constants'
import type { MetaResponse, OutboxList } from '@generated/openapi'
import { zMetaResponse, zOutboxList } from '@generated/openapi/zod.gen'

import { get } from './http'

export const fetchMeta = (signal?: AbortSignal): Promise<MetaResponse> =>
  get(API_ROUTES.meta, zMetaResponse, { signal })

export const fetchOutbox = (signal?: AbortSignal): Promise<OutboxList> =>
  get(API_ROUTES.outbox, zOutboxList, { signal })
