import { act, renderHook } from '@testing-library/react'

import { useConfirmDelete } from '@hooks/useConfirmDelete'

describe('useConfirmDelete', () => {
  it('waits for a confirmation before it runs the deletion', async () => {
    const run = vi.fn(() => Promise.resolve())
    const { result } = renderHook(() => useConfirmDelete(run))
    act(() => result.current.request('a'))
    expect(result.current.isOpen).toBe(true)
    expect(run).not.toHaveBeenCalled()
    await act(() => result.current.confirm())
    expect(run).toHaveBeenCalledWith('a')
    expect(result.current.isOpen).toBe(false)
  })

  it('forgets the target when it is cancelled', async () => {
    const run = vi.fn(() => Promise.resolve())
    const { result } = renderHook(() => useConfirmDelete(run))
    act(() => result.current.ask('a')())
    act(() => result.current.close())
    await act(() => result.current.confirm())
    expect(run).not.toHaveBeenCalled()
    expect(result.current.isOpen).toBe(false)
  })
})
