import { act, renderHook } from '@testing-library/react'

import { useRunOptions } from '@hooks/useRunOptions'

describe('useRunOptions', () => {
  it('starts automatic with no instruction', () => {
    const { result } = renderHook(() => useRunOptions())
    expect(result.current.options).toEqual({ toneId: null, instruction: null, referenceUrls: [] })
  })

  it('turns the typed instruction into trimmed options', () => {
    const { result } = renderHook(() => useRunOptions())
    act(() => {
      result.current.setToneId('tone-1')
      result.current.setInstruction('  offer a refund ')
    })
    expect(result.current.options).toEqual({
      toneId: 'tone-1',
      instruction: 'offer a refund',
      referenceUrls: [],
    })
  })

  it('turns typed addresses into a list and clears them on reset', () => {
    const { result } = renderHook(() => useRunOptions())
    act(() => result.current.setReferenceUrls('https://a.com\n\n https://b.com '))
    expect(result.current.options.referenceUrls).toEqual(['https://a.com', 'https://b.com'])
    act(() => result.current.reset())
    expect(result.current.options.referenceUrls).toEqual([])
  })

  it('clears the instruction but keeps the tone', () => {
    const { result } = renderHook(() => useRunOptions())
    act(() => {
      result.current.setToneId('tone-2')
      result.current.setInstruction('x')
    })
    act(() => result.current.reset())
    expect(result.current.options).toEqual({
      toneId: 'tone-2',
      instruction: null,
      referenceUrls: [],
    })
  })
})
