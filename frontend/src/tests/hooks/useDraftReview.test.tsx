import { act, renderHook } from '@testing-library/react'

import { useDraftReview } from '@hooks/useDraftReview'
import * as drafts from '@requests/drafts.requests'
import * as emails from '@requests/emails.requests'

import { DRAFT } from '../helpers/fixtures'

afterEach(() => vi.restoreAllMocks())

describe('useDraftReview', () => {
  it('approves the draft and then refreshes', async () => {
    const approve = vi
      .spyOn(drafts, 'approveDraft')
      .mockResolvedValue({ draft: DRAFT, outbox: null })
    const onChanged = vi.fn().mockResolvedValue(undefined)
    const { result } = renderHook(() => useDraftReview('draft-1', 'email-1', onChanged))
    await act(() => result.current.approve.run('edited text'))
    expect(approve).toHaveBeenCalledWith('draft-1', 'edited text')
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it('rejects the draft', async () => {
    const reject = vi.spyOn(drafts, 'rejectDraft').mockResolvedValue({ draft: DRAFT, outbox: null })
    const { result } = renderHook(() =>
      useDraftReview('draft-1', 'email-1', vi.fn().mockResolvedValue(undefined)),
    )
    await act(() => result.current.reject.run(null))
    expect(reject).toHaveBeenCalledWith('draft-1', null)
  })

  it('does nothing without a draft', async () => {
    const approve = vi.spyOn(drafts, 'approveDraft')
    const { result } = renderHook(() =>
      useDraftReview(null, 'email-1', vi.fn().mockResolvedValue(undefined)),
    )
    await act(() => result.current.approve.run(null))
    expect(approve).not.toHaveBeenCalled()
  })

  it('runs the agent again with the chosen options', async () => {
    const rerun = vi.spyOn(emails, 'rerunEmail').mockResolvedValue(undefined)
    const { result } = renderHook(() =>
      useDraftReview('draft-1', 'email-1', vi.fn().mockResolvedValue(undefined)),
    )
    await act(() =>
      result.current.rerun.run({ toneId: 'tone-1', instruction: null, referenceUrls: [] }),
    )
    expect(rerun).toHaveBeenCalledWith('email-1', {
      toneId: 'tone-1',
      instruction: null,
      referenceUrls: [],
    })
  })

  it('exposes a failure as the error', async () => {
    vi.spyOn(drafts, 'approveDraft').mockRejectedValue(new Error('conflict'))
    const { result } = renderHook(() =>
      useDraftReview('draft-1', 'email-1', vi.fn().mockResolvedValue(undefined)),
    )
    await act(() => result.current.approve.run(null))
    expect(result.current.error?.message).toBe('conflict')
  })
})
