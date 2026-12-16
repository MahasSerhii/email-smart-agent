import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { usePagination } from '@hooks/usePagination'

describe('usePagination', () => {
  it('slices into pages and moves between them', () => {
    const { result } = renderHook(() => usePagination(25, 10, 'a'))
    expect(result.current).toMatchObject({ start: 0, end: 10, pageCount: 3, hasNext: true })
    act(() => result.current.next())
    expect(result.current).toMatchObject({ start: 10, end: 20, hasPrevious: true })
    act(() => result.current.next())
    expect(result.current).toMatchObject({ start: 20, end: 25, hasNext: false })
    act(() => result.current.previous())
    expect(result.current.page).toBe(1)
  })

  it('goes back to the first page when the key changes', () => {
    const { result, rerender } = renderHook(({ key }) => usePagination(25, 10, key), {
      initialProps: { key: 'a' },
    })
    act(() => result.current.goTo(2))
    expect(result.current.page).toBe(2)
    rerender({ key: 'b' })
    expect(result.current.page).toBe(0)
  })

  it('stays inside the list when it shrinks', () => {
    const { result, rerender } = renderHook(({ total }) => usePagination(total, 10, 'a'), {
      initialProps: { total: 25 },
    })
    act(() => result.current.goTo(2))
    rerender({ total: 5 })
    expect(result.current).toMatchObject({ page: 0, start: 0, end: 5, pageCount: 1 })
  })
})
