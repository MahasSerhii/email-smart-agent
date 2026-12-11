import { act, renderHook } from '@testing-library/react'

import { useAsyncAction } from '@hooks/useAsyncAction'

describe('useAsyncAction', () => {
  it('ignores a second call while the first is still running', async () => {
    let release: () => void = () => undefined
    const action = vi.fn(() => new Promise<void>((resolve) => (release = resolve)))
    const { result } = renderHook(() => useAsyncAction(action))

    await act(async () => {
      void result.current.run()
      void result.current.run()
    })
    expect(action).toHaveBeenCalledTimes(1)
    expect(result.current.isPending).toBe(true)

    await act(async () => release())
    expect(result.current.isPending).toBe(false)
  })

  it('captures failures instead of throwing', async () => {
    const { result } = renderHook(() =>
      useAsyncAction(async () => Promise.reject(new Error('nope'))),
    )
    await act(async () => result.current.run())
    expect(result.current.error?.message).toBe('nope')
  })
})
