import { API_ROUTES } from '@constants/api.constants'
import type { SyncRequest, SyncResultView } from '@generated/openapi'
import { zSyncResultView } from '@generated/openapi/zod.gen'

import { post, postVoid } from './http'

export const testConnection = (id: string): Promise<void> =>
  postVoid(API_ROUTES.mailboxConnectionTest(id), {})

export const syncMailbox = (id: string, period: SyncRequest = {}): Promise<SyncResultView> =>
  post(API_ROUTES.mailboxSync(id), zSyncResultView, period)
