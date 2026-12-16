import { hasTooManyUrls, isHttpUrl, parseUrlLines, withScheme } from '@utils/url-lines'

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

describe('isHttpUrl', () => {
  it('accepts http and https addresses only', () => {
    expect(isHttpUrl(' https://shop.example.com/policy ')).toBe(true)
    expect(isHttpUrl('http://a.com')).toBe(true)
    expect(isHttpUrl('ftp://a.com')).toBe(false)
    expect(isHttpUrl('shop.example.com')).toBe(false)
    expect(isHttpUrl('https://a.com b')).toBe(false)
  })
})

describe('withScheme', () => {
  it('adds https to a bare address and keeps an existing scheme', () => {
    expect(withScheme(' evalue.cz ')).toBe('https://evalue.cz')
    expect(withScheme('www.evalue.cz/about')).toBe('https://www.evalue.cz/about')
    expect(withScheme('http://evalue.cz')).toBe('http://evalue.cz')
    expect(withScheme('//evalue.cz')).toBe('https://evalue.cz')
    expect(withScheme('   ')).toBe('')
  })
})
