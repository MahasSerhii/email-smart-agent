import { renderHook, waitFor } from '@testing-library/react'

import { useRemoteData } from '@hooks/useRemoteData'

describe('useRemoteData', () => {
  it('stays idle while disabled', () => {
    const load = vi.fn()
    const { result } = renderHook(() => useRemoteData(load, false))
    expect(result.current).toEqual({ data: null, loading: false, error: null })
    expect(load).not.toHaveBeenCalled()
  })

  it('loads the data when enabled', async () => {
    const load = vi.fn().mockResolvedValue({ ok: true })
    const { result } = renderHook(() => useRemoteData(load, true))
    await waitFor(() => expect(result.current.data).toEqual({ ok: true }))
    expect(result.current.loading).toBe(false)
  })

  it('reports a failure as an error', async () => {
    const load = vi.fn().mockRejectedValue(new Error('down'))
    const { result } = renderHook(() => useRemoteData(load, true))
    await waitFor(() => expect(result.current.error?.message).toBe('down'))
    expect(result.current.data).toBeNull()
  })
})
