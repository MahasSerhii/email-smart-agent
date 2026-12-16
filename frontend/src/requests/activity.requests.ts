import { API_ROUTES } from '@constants/api.constants'
import type { ActivityList } from '@generated/openapi'
import { zActivityList } from '@generated/openapi/zod.gen'

import { get } from './http'

export const fetchActivity = (
  page: number,
  pageSize: number,
  signal?: AbortSignal,
): Promise<ActivityList> =>
  get(`${API_ROUTES.activity}?page=${page}&pageSize=${pageSize}`, zActivityList, { signal })
