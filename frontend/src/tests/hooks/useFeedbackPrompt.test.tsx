import { act, renderHook } from '@testing-library/react'
import { FEEDBACK_INTERVAL_MS, FEEDBACK_STORAGE_KEY } from '@constants/app.constants'

import { useFeedbackPrompt } from '@hooks/useFeedbackPrompt'

const stored = () => JSON.parse(window.localStorage.getItem(FEEDBACK_STORAGE_KEY) ?? 'null')

describe('useFeedbackPrompt', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
  })
  afterEach(() => vi.useRealTimers())

  it('opens after ten minutes and again ten minutes after it was postponed', () => {
    const { result } = renderHook(() => useFeedbackPrompt(false))
    act(() => vi.advanceTimersByTime(FEEDBACK_INTERVAL_MS - 1000))
    expect(result.current.isOpen).toBe(false)
    act(() => vi.advanceTimersByTime(1000))
    expect(result.current.isOpen).toBe(true)

    act(() => result.current.dismiss(false))
    expect(result.current.isOpen).toBe(false)
    act(() => vi.advanceTimersByTime(FEEDBACK_INTERVAL_MS))
    expect(result.current.isOpen).toBe(true)
  })

  it('never opens again once the visitor chose so', () => {
    const { result } = renderHook(() => useFeedbackPrompt(false))
    act(() => vi.advanceTimersByTime(FEEDBACK_INTERVAL_MS))
    act(() => result.current.dismiss(true))
    expect(stored().neverShow).toBe(true)
    act(() => vi.advanceTimersByTime(FEEDBACK_INTERVAL_MS * 3))
    expect(result.current.isOpen).toBe(false)
  })

  it('waits while an answer is being written', () => {
    const { result, rerender } = renderHook(({ busy }) => useFeedbackPrompt(busy), {
      initialProps: { busy: true },
    })
    act(() => vi.advanceTimersByTime(FEEDBACK_INTERVAL_MS + 1000))
    expect(result.current.isOpen).toBe(false)
    rerender({ busy: false })
    act(() => vi.advanceTimersByTime(60_000))
    expect(result.current.isOpen).toBe(true)
  })

  it('does not ask again after feedback was sent', () => {
    const { result } = renderHook(() => useFeedbackPrompt(false))
    act(() => vi.advanceTimersByTime(FEEDBACK_INTERVAL_MS))
    act(() => result.current.markSent())
    act(() => result.current.dismiss(false))
    expect(stored().neverShow).toBe(true)
  })
})
