import { renderHook, waitFor } from '@testing-library/react'

import * as requests from '@requests/usage.requests'

import { useUsageSummary } from '@hooks/useUsageSummary'

const ZERO = { calls: 0, tokensIn: 0, tokensOut: 0, costUsd: 0 }
const SUMMARY = {
  today: ZERO,
  month: ZERO,
  monthByKind: [],
  monthByModel: [],
  daily: [],
  monthlyBudgetUsd: 0,
}

afterEach(() => vi.restoreAllMocks())

describe('useUsageSummary', () => {
  it('does not call the server while closed', () => {
    const spy = vi.spyOn(requests, 'fetchUsageSummary')
    const { result } = renderHook(() => useUsageSummary(false))
    expect(result.current).toEqual({ summary: null, loading: false, error: null })
    expect(spy).not.toHaveBeenCalled()
  })

  it('loads the summary when opened', async () => {
    vi.spyOn(requests, 'fetchUsageSummary').mockResolvedValue(SUMMARY)
    const { result } = renderHook(() => useUsageSummary(true))
    await waitFor(() => expect(result.current.summary).toEqual(SUMMARY))
    expect(result.current.loading).toBe(false)
  })

  it('keeps the error when loading fails', async () => {
    vi.spyOn(requests, 'fetchUsageSummary').mockRejectedValue(new Error('down'))
    const { result } = renderHook(() => useUsageSummary(true))
    await waitFor(() => expect(result.current.error?.message).toBe('down'))
    expect(result.current.summary).toBeNull()
  })
})
