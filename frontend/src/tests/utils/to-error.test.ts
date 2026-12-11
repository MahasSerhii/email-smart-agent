import { toError } from '@utils/to-error'

describe('toError', () => {
  it('keeps an Error as it is', () => {
    const error = new Error('x')
    expect(toError(error)).toBe(error)
  })

  it('wraps anything else', () => {
    expect(toError('boom').message).toBe('boom')
  })
})
