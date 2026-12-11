import { API_ROUTES } from '@constants/api.constants'
import type { MailboxList } from '@generated/openapi'
import { zMailboxList } from '@generated/openapi/zod.gen'

import { get } from './http'

export const fetchMailboxes = (signal?: AbortSignal): Promise<MailboxList> =>
  get(API_ROUTES.mailboxes, zMailboxList, { signal })
