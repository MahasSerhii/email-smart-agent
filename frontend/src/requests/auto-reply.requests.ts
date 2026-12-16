import { API_ROUTES } from '@constants/api.constants'
import type { AutoReplyView } from '@generated/openapi'
import { zAutoReplyView } from '@generated/openapi/zod.gen'

import { get, put } from './http'

export const fetchAutoReply = (signal?: AbortSignal): Promise<AutoReplyView> =>
  get(API_ROUTES.autoReply, zAutoReplyView, { signal })

export const setAutoReply = (enabled: boolean): Promise<AutoReplyView> =>
  put(API_ROUTES.autoReply, zAutoReplyView, { enabled })
