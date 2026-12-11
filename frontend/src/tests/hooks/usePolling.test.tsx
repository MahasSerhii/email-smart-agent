import { renderHook } from '@testing-library/react'

import { usePolling } from '@hooks/usePolling'

describe('usePolling', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('calls the callback on every interval while active', () => {
    const callback = vi.fn()
    renderHook(() => usePolling(callback, true, 1000))
    vi.advanceTimersByTime(3000)
    expect(callback).toHaveBeenCalledTimes(3)
  })

  it('does nothing while inactive', () => {
    const callback = vi.fn()
    renderHook(() => usePolling(callback, false, 1000))
    vi.advanceTimersByTime(3000)
    expect(callback).not.toHaveBeenCalled()
  })

  it('stops when it becomes inactive and uses the latest callback', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = renderHook(({ callback, active }) => usePolling(callback, active, 1000), {
      initialProps: { callback: first, active: true },
    })
    rerender({ callback: second, active: true })
    vi.advanceTimersByTime(1000)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
    rerender({ callback: second, active: false })
    vi.advanceTimersByTime(3000)
    expect(second).toHaveBeenCalledTimes(1)
  })
})
