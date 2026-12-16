import { act, renderHook } from '@testing-library/react'

import { useCopyText } from '@hooks/useCopyText'

const mockClipboard = (writeText: (text: string) => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

describe('useCopyText', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('copies the text and shows the copied state for a moment', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    mockClipboard(writeText)
    const { result } = renderHook(() => useCopyText())

    await act(async () => result.current.copy('hello'))
    expect(writeText).toHaveBeenCalledWith('hello')
    expect(result.current.copied).toBe(true)

    act(() => vi.advanceTimersByTime(2100))
    expect(result.current.copied).toBe(false)
  })

  it('reports a failure when the clipboard is refused', async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error('denied')))
    const { result } = renderHook(() => useCopyText())

    await act(async () => result.current.copy('hello'))
    expect(result.current.copied).toBe(false)
    expect(result.current.failed).toBe(true)
  })
})
