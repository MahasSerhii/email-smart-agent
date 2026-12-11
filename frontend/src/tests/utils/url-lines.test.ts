import { hasTooManyUrls, parseUrlLines } from '@utils/url-lines'

describe('url lines', () => {
  it('splits lines, trims and drops blanks and duplicates', () => {
    expect(parseUrlLines(' https://a.com \r\n\nhttps://b.com\nhttps://a.com')).toEqual([
      'https://a.com',
      'https://b.com',
    ])
  })

  it('returns nothing for empty text', () => {
    expect(parseUrlLines('  \n ')).toEqual([])
  })

  it('flags more than three addresses', () => {
    expect(hasTooManyUrls('a\nb\nc')).toBe(false)
    expect(hasTooManyUrls('a\nb\nc\nd')).toBe(true)
  })
})
