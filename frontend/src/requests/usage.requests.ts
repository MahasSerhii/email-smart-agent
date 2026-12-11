import { API_ROUTES } from '@constants/api.constants'
import type { UsageSummary } from '@generated/openapi'
import { zUsageSummary } from '@generated/openapi/zod.gen'

import { get } from './http'

export const fetchUsageSummary = (signal?: AbortSignal): Promise<UsageSummary> =>
  get(API_ROUTES.usage, zUsageSummary, { signal })
