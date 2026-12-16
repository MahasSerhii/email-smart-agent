import { fromLines, toLines } from '@utils/policy-lists'

describe('policy lists', () => {
  it('splits lines and commas, trims and drops blanks', () => {
    expect(toLines(' delivery, order \n\n payment ')).toEqual(['delivery', 'order', 'payment'])
  })

  it('joins items one per line', () => {
    expect(fromLines(['a', 'b'])).toBe('a\nb')
  })
})
