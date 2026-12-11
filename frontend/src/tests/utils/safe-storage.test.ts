import { orElse } from '@utils/safe-storage'

describe('orElse', () => {
  it('returns the result of the action', () => {
    expect(orElse('fallback', () => 'value')).toBe('value')
  })

  it('returns the fallback when the action throws', () => {
    expect(
      orElse(7, () => {
        throw new Error('storage is blocked')
      }),
    ).toBe(7)
  })

  it('keeps falsy results instead of replacing them with the fallback', () => {
    expect(orElse(true, () => false)).toBe(false)
    expect(orElse('x', () => '')).toBe('')
  })
})
