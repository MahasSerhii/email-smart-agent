import { API_ROUTES } from '@constants/api.constants'
import type { OverviewView } from '@generated/openapi'
import { zOverviewView } from '@generated/openapi/zod.gen'

import { get } from './http'

export const fetchOverview = (
  mailboxId: string | null,
  signal?: AbortSignal,
): Promise<OverviewView> => {
  const query = mailboxId ? `?mailboxId=${encodeURIComponent(mailboxId)}` : ''
  return get(`${API_ROUTES.overview}${query}`, zOverviewView, { signal })
}
