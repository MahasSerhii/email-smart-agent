import { formatPoints, parseKeywords, parseScore } from '@utils/priority'

describe('priority utils', () => {
  it('shows a plus sign for positive points', () => {
    expect(formatPoints(12)).toBe('+12')
    expect(formatPoints(0)).toBe('0')
    expect(formatPoints(-4)).toBe('-4')
  })

  it('splits keywords by comma, trims and removes duplicates', () => {
    expect(parseKeywords(' urgent, refund ,urgent,, ')).toEqual(['urgent', 'refund'])
    expect(parseKeywords('')).toEqual([])
  })

  it('accepts only whole numbers as a score', () => {
    expect(parseScore('15')).toBe(15)
    expect(parseScore('-3')).toBe(-3)
    expect(parseScore('')).toBeNull()
    expect(parseScore('1.5')).toBeNull()
    expect(parseScore('abc')).toBeNull()
  })
})
