import { act, renderHook, waitFor } from '@testing-library/react'

import { useBackendHealth } from '@hooks/useBackendHealth'

describe('useBackendHealth', () => {
  afterEach(() => vi.restoreAllMocks())

  it('reports the backend as reachable when health answers', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{}', { status: 200 }))
    const { result } = renderHook(() => useBackendHealth())
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(result.current.isReachable).toBe(true)
  })

  it('reports an outage and recovers after a retry', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('down'))
    const { result } = renderHook(() => useBackendHealth())
    await waitFor(() => expect(result.current.isReachable).toBe(false))
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }))
    await act(async () => result.current.check())
    expect(result.current.isReachable).toBe(true)
  })
})
