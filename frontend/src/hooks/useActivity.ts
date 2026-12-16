import { useCallback, useMemo, useState } from 'react'

import { PAGE_SIZE } from '@constants/app.constants'
import type { ActivityList } from '@generated/openapi'
import { fetchActivity } from '@requests/activity.requests'

import { useRefreshable } from './useRefreshable'

const EMPTY: ActivityList = { items: [], total: 0 }

export const useActivity = () => {
  const [page, setPage] = useState(0)
  const load = useCallback((signal?: AbortSignal) => fetchActivity(page, PAGE_SIZE, signal), [page])
  const { data, error, isLoaded } = useRefreshable<ActivityList>(load, EMPTY)
  const pageCount = Math.max(1, Math.ceil(data.total / PAGE_SIZE))
  const next = useCallback(
    () => setPage((current) => Math.min(current + 1, pageCount - 1)),
    [pageCount],
  )
  const previous = useCallback(() => setPage((current) => Math.max(current - 1, 0)), [])

  return useMemo(
    () => ({
      items: data.items,
      total: data.total,
      error,
      isLoaded,
      start: page * PAGE_SIZE,
      end: Math.min((page + 1) * PAGE_SIZE, data.total),
      pageCount,
      hasPrevious: page > 0,
      hasNext: page < pageCount - 1,
      next,
      previous,
    }),
    [data, error, isLoaded, page, pageCount, next, previous],
  )
}
