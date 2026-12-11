import { act, renderHook, waitFor } from '@testing-library/react'

import { useEmailList } from '@hooks/useEmailList'
import * as requests from '@requests/emails.requests'

import { SUMMARY } from '../helpers/fixtures'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('useEmailList', () => {
  it('loads the emails once', async () => {
    const fetchEmails = vi.spyOn(requests, 'fetchEmails').mockResolvedValue({ emails: [SUMMARY] })
    const { result } = renderHook(() => useEmailList(requests.DEFAULT_EMAIL_QUERY))
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    expect(result.current.emails).toEqual([SUMMARY])
    expect(fetchEmails).toHaveBeenCalledTimes(1)
  })

  it('polls while an email is still being processed', async () => {
    const running = { ...SUMMARY, runStatus: 'running' as const }
    const fetchEmails = vi
      .spyOn(requests, 'fetchEmails')
      .mockResolvedValueOnce({ emails: [running] })
      .mockResolvedValue({ emails: [SUMMARY] })
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { result } = renderHook(() => useEmailList(requests.DEFAULT_EMAIL_QUERY))
    await waitFor(() => expect(result.current.emails[0]?.runStatus).toBe('running'))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    await waitFor(() => expect(result.current.emails[0]?.runStatus).toBe('completed'))
    const calls = fetchEmails.mock.calls.length
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(fetchEmails.mock.calls.length).toBe(calls)
  })

  it('keeps the error when loading fails', async () => {
    vi.spyOn(requests, 'fetchEmails').mockRejectedValue(new Error('down'))
    const { result } = renderHook(() => useEmailList(requests.DEFAULT_EMAIL_QUERY))
    await waitFor(() => expect(result.current.error?.message).toBe('down'))
    expect(result.current.isLoaded).toBe(true)
  })
})
