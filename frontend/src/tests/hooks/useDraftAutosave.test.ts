import { act, renderHook } from '@testing-library/react'

import { AutosaveState, useDraftAutosave } from '@hooks/useDraftAutosave'

const DELAY = 100

describe('useDraftAutosave', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('saves nothing while the text is unchanged', () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    const { result } = renderHook(() =>
      useDraftAutosave({ value: 'Hi', saved: 'Hi', onSave, delayMs: DELAY }),
    )
    act(() => vi.advanceTimersByTime(DELAY * 3))
    expect(onSave).not.toHaveBeenCalled()
    expect(result.current.isUnsaved).toBe(false)
  })

  it('saves an edit after a pause and then reports it as saved', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    const { result } = renderHook(() =>
      useDraftAutosave({ value: 'Hi there', saved: 'Hi', onSave, delayMs: DELAY }),
    )
    expect(result.current.isUnsaved).toBe(true)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DELAY)
    })
    expect(onSave).toHaveBeenCalledWith('Hi there')
    expect(result.current.state).toBe(AutosaveState.Saved)
    expect(result.current.isUnsaved).toBe(false)
  })

  it('reports a failed save and keeps the edit marked as unsaved', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() =>
      useDraftAutosave({ value: 'Hi there', saved: 'Hi', onSave, delayMs: DELAY }),
    )
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DELAY)
    })
    expect(result.current.state).toBe(AutosaveState.Failed)
    expect(result.current.isUnsaved).toBe(true)
  })

  it('never saves an empty draft', () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    renderHook(() => useDraftAutosave({ value: '  ', saved: 'Hi', onSave, delayMs: DELAY }))
    act(() => vi.advanceTimersByTime(DELAY * 3))
    expect(onSave).not.toHaveBeenCalled()
  })

  it('warns before the page is left with an unsaved edit', () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    renderHook(() => useDraftAutosave({ value: 'Edited', saved: 'Hi', onSave, delayMs: DELAY }))
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})
