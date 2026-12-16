import { renderHook, waitFor } from '@testing-library/react'

import { useRefreshable } from '@hooks/useRefreshable'

describe('useRefreshable', () => {
  it('is not loaded until a request that was not aborted finishes', async () => {
    const load = vi.fn((signal?: AbortSignal) =>
      Promise.resolve(signal?.aborted ? 'stale' : 'fresh'),
    )
    const { result } = renderHook(() => useRefreshable(load, 'initial'))
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    expect(result.current.data).toBe('fresh')
  })

  it('stays not loaded when the only request was aborted', async () => {
    const load = vi.fn(() => Promise.resolve('late'))
    const { result, unmount } = renderHook(() => useRefreshable(load, 'initial'))
    unmount()
    await Promise.resolve()
    expect(result.current.isLoaded).toBe(false)
    expect(result.current.data).toBe('initial')
  })
})
