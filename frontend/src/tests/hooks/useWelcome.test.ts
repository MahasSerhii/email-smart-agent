import { act, renderHook } from '@testing-library/react'

import { useWelcome } from '@hooks/useWelcome'
import { isWelcomeDone } from '@utils/welcome-flag'

describe('useWelcome', () => {
  beforeEach(() => window.localStorage.clear())

  it('opens only for an empty start', () => {
    expect(renderHook(() => useWelcome(false)).result.current.isOpen).toBe(false)
    expect(renderHook(() => useWelcome(true)).result.current.isOpen).toBe(true)
  })

  it('stays closed once answered, also after a reload', () => {
    const { result, unmount } = renderHook(() => useWelcome(true))
    act(() => result.current.dismiss())
    expect(result.current.isOpen).toBe(false)
    expect(isWelcomeDone()).toBe(true)
    unmount()
    expect(renderHook(() => useWelcome(true)).result.current.isOpen).toBe(false)
  })
})
