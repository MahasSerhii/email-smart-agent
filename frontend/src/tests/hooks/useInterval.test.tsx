import { renderHook } from '@testing-library/react'

import { useInterval } from '@hooks/useInterval'

afterEach(() => vi.useRealTimers())

describe('useInterval', () => {
  it('calls the callback on every tick and stops after unmount', () => {
    vi.useFakeTimers()
    const callback = vi.fn()
    const { unmount } = renderHook(() => useInterval(callback, 1000, true))
    vi.advanceTimersByTime(3000)
    expect(callback).toHaveBeenCalledTimes(3)
    unmount()
    vi.advanceTimersByTime(3000)
    expect(callback).toHaveBeenCalledTimes(3)
  })

  it('does nothing while disabled', () => {
    vi.useFakeTimers()
    const callback = vi.fn()
    renderHook(() => useInterval(callback, 1000, false))
    vi.advanceTimersByTime(5000)
    expect(callback).not.toHaveBeenCalled()
  })
})
