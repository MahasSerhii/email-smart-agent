import { useCallback, useEffect, useMemo, useState } from 'react'

export const usePagination = (total: number, pageSize: number, resetKey: string) => {
  const [requested, setRequested] = useState(0)
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(requested, pageCount - 1)

  useEffect(() => setRequested(0), [resetKey])

  const next = useCallback(() => setRequested(Math.min(page + 1, pageCount - 1)), [page, pageCount])
  const previous = useCallback(() => setRequested(Math.max(page - 1, 0)), [page])
  const goTo = useCallback(
    (target: number) => setRequested(Math.min(Math.max(target, 0), pageCount - 1)),
    [pageCount],
  )

  return useMemo(
    () => ({
      page,
      pageCount,
      start: page * pageSize,
      end: Math.min((page + 1) * pageSize, total),
      hasPrevious: page > 0,
      hasNext: page < pageCount - 1,
      next,
      previous,
      goTo,
    }),
    [page, pageCount, pageSize, total, next, previous, goTo],
  )
}
