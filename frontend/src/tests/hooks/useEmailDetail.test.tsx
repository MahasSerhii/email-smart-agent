import { renderHook, waitFor } from '@testing-library/react'

import { useEmailDetail } from '@hooks/useEmailDetail'
import * as requests from '@requests/emails.requests'

import { DETAIL } from '../helpers/fixtures'

afterEach(() => vi.restoreAllMocks())

describe('useEmailDetail', () => {
  it('does not load without an id', () => {
    const fetchEmail = vi.spyOn(requests, 'fetchEmail')
    const { result } = renderHook(() => useEmailDetail(null))
    expect(result.current.detail).toBeNull()
    expect(fetchEmail).not.toHaveBeenCalled()
  })

  it('loads the selected email', async () => {
    vi.spyOn(requests, 'fetchEmail').mockResolvedValue(DETAIL)
    const { result } = renderHook(() => useEmailDetail('email-1'))
    await waitFor(() => expect(result.current.detail).toEqual(DETAIL))
  })

  it('clears the old email when the selection changes', async () => {
    const fetchEmail = vi.spyOn(requests, 'fetchEmail').mockResolvedValue(DETAIL)
    const { result, rerender } = renderHook(({ id }) => useEmailDetail(id), {
      initialProps: { id: 'email-1' as string | null },
    })
    await waitFor(() => expect(result.current.detail).not.toBeNull())
    rerender({ id: null })
    await waitFor(() => expect(result.current.detail).toBeNull())
    expect(fetchEmail).toHaveBeenCalledTimes(1)
  })

  it('keeps the error when loading fails', async () => {
    vi.spyOn(requests, 'fetchEmail').mockRejectedValue(new Error('gone'))
    const { result } = renderHook(() => useEmailDetail('email-1'))
    await waitFor(() => expect(result.current.error?.message).toBe('gone'))
  })
})
