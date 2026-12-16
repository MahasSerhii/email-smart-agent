import { act, renderHook } from '@testing-library/react'

import { useEmailSelection } from '@hooks/useEmailSelection'

const IDS = ['a', 'b', 'c']

describe('useEmailSelection', () => {
  it('starts empty', () => {
    const { result } = renderHook(() => useEmailSelection(IDS))
    expect(result.current.count).toBe(0)
    expect(result.current.allSelected).toBe(false)
  })

  it('toggles one email on and off', () => {
    const { result } = renderHook(() => useEmailSelection(IDS))
    act(() => result.current.toggle('b'))
    expect([...result.current.selected]).toEqual(['b'])
    act(() => result.current.toggle('b'))
    expect(result.current.count).toBe(0)
  })

  it('selects and clears everything', () => {
    const { result } = renderHook(() => useEmailSelection(IDS))
    act(() => result.current.toggleAll(true))
    expect(result.current.allSelected).toBe(true)
    act(() => result.current.clear())
    expect(result.current.count).toBe(0)
  })

  it('drops ids that left the list', () => {
    const { result, rerender } = renderHook(({ ids }) => useEmailSelection(ids), {
      initialProps: { ids: IDS },
    })
    act(() => result.current.toggleAll(true))
    rerender({ ids: ['a'] })
    expect([...result.current.selected]).toEqual(['a'])
  })
})
