import { act, renderHook } from '@testing-library/react'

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

  it('loads the demo emails', async () => {
    vi.spyOn(requests, 'loadDemoEmails').mockResolvedValue({ emailIds: ['a'] })
    const { result, onCreated } = setup()
    await act(() => result.current.demo.run())
    expect(onCreated).toHaveBeenCalledWith(['a'])
  })

  it('deletes an email and then tells the screen', async () => {
    const remove = vi.spyOn(requests, 'deleteEmail').mockResolvedValue(undefined)
    const { result, onRemoved } = setup()
    await act(() => result.current.remove.run('a'))
    expect(remove).toHaveBeenCalledWith('a')
    expect(onRemoved).toHaveBeenCalledWith('a')
  })
})
