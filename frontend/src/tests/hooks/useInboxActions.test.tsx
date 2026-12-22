import { act, renderHook } from '@testing-library/react'

import { BulkAction } from '@constants/bulk.constants'
import { useInboxActions } from '@hooks/useInboxActions'
import * as requests from '@requests/emails.requests'

afterEach(() => vi.restoreAllMocks())

const setup = () => {
  const onCreated = vi.fn().mockResolvedValue(undefined)
  const onRemoved = vi.fn().mockResolvedValue(undefined)
  const onChanged = vi.fn().mockResolvedValue(undefined)
  const hook = renderHook(() => useInboxActions({ onCreated, onRemoved, onChanged }))
  return { ...hook, onCreated, onRemoved, onChanged }
}

describe('useInboxActions', () => {
  it('reports the new ids and clears the form after a paste', async () => {
    vi.spyOn(requests, 'createEmail').mockResolvedValue({ emailIds: ['a', 'b'] })
    const onDone = vi.fn()
    const { result, onCreated } = setup()
    await act(() =>
      result.current.submit.run(
        { raw: 'Hi', toneId: null, instruction: null, referenceUrls: [] },
        onDone,
      ),
    )
    expect(onCreated).toHaveBeenCalledWith(['a', 'b'])
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('keeps the form when sending fails', async () => {
    vi.spyOn(requests, 'createEmail').mockRejectedValue(new Error('too long'))
    const onDone = vi.fn()
    const { result } = setup()
    await act(() =>
      result.current.submit.run(
        { raw: 'Hi', toneId: null, instruction: null, referenceUrls: [] },
        onDone,
      ),
    )
    expect(onDone).not.toHaveBeenCalled()
    expect(result.current.error?.message).toBe('too long')
  })

  it('uploads a file', async () => {
    const upload = vi.spyOn(requests, 'uploadEmail').mockResolvedValue({ emailIds: ['a'] })
    const { result, onCreated } = setup()
    const file = new File(['x'], 'a.eml')
    await act(() =>
      result.current.upload.run(file, { toneId: 'tone-1', instruction: null, referenceUrls: [] }),
    )
    expect(upload).toHaveBeenCalledWith(file, {
      toneId: 'tone-1',
      instruction: null,
      referenceUrls: [],
    })
    expect(onCreated).toHaveBeenCalledWith(['a'])
  })

  it('deletes an email and then tells the screen', async () => {
    const remove = vi.spyOn(requests, 'deleteEmail').mockResolvedValue(undefined)
    const { result, onRemoved } = setup()
    await act(() => result.current.remove.run('a'))
    expect(remove).toHaveBeenCalledWith('a')
    expect(onRemoved).toHaveBeenCalledWith('a')
  })

  it('applies a bulk action to every id and refreshes once', async () => {
    const trash = vi.spyOn(requests, 'trashEmail').mockResolvedValue(undefined)
    const { result, onRemoved } = setup()
    await act(() => result.current.bulk.run(['a', 'b', 'c'], BulkAction.Trash))
    expect(trash).toHaveBeenCalledTimes(3)
    expect(onRemoved).toHaveBeenCalledTimes(1)
    expect(onRemoved).toHaveBeenCalledWith(null)
  })

  it('sends the flag for a bulk status change', async () => {
    const flags = vi.spyOn(requests, 'updateEmailFlags').mockResolvedValue(undefined)
    const { result } = setup()
    await act(() => result.current.bulk.run(['a'], BulkAction.MarkApproved))
    expect(flags).toHaveBeenCalledWith('a', { status: 'approved' })
  })

  it('refreshes the data sources after the demo data is loaded', async () => {
    vi.spyOn(requests, 'loadDemoEmails').mockResolvedValue(undefined)
    const onDemoLoaded = vi.fn().mockResolvedValue(undefined)
    const onChanged = vi.fn().mockResolvedValue(undefined)
    const { result } = renderHook(() =>
      useInboxActions({
        onCreated: vi.fn(),
        onRemoved: vi.fn(),
        onChanged,
        onDemoLoaded,
      }),
    )
    await act(() => result.current.loadDemo.run())
    expect(onChanged).toHaveBeenCalledTimes(1)
    expect(onDemoLoaded).toHaveBeenCalledTimes(1)
  })
})
