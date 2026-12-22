import { findMatches, stepIndex } from '@utils/text-search'

describe('text search', () => {
  it('finds every match ignoring case and surrounding spaces', () => {
    expect(findMatches('CV here, cv there, Cv', ' cv ')).toEqual([0, 9, 19])
  })

  it('finds nothing for an empty query or no match', () => {
    expect(findMatches('abc', '  ')).toEqual([])
    expect(findMatches('abc', 'x')).toEqual([])
  })

  it('does not overlap matches', () => {
    expect(findMatches('aaaa', 'aa')).toEqual([0, 2])
  })

  it('steps forward and backward around the ends', () => {
    expect(stepIndex(2, 3, 1)).toBe(0)
    expect(stepIndex(0, 3, -1)).toBe(2)
    expect(stepIndex(0, 0, 1)).toBe(0)
  })
})
