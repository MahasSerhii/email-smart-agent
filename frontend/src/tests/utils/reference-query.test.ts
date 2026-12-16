import { ReferenceMarker } from '@constants/api.enums'
import { filterNames, findReferenceQuery, insertReference } from '@utils/reference-query'

describe('findReferenceQuery', () => {
  it('finds a data source query right before the caret', () => {
    const text = 'Use //Pri'
    expect(findReferenceQuery(text, text.length)).toEqual({
      marker: ReferenceMarker.Source,
      query: 'Pri',
      start: 4,
    })
  })

  it('finds a tone query on a new line', () => {
    const text = 'Line one\n##'
    expect(findReferenceQuery(text, text.length)).toEqual({
      marker: ReferenceMarker.Tone,
      query: '',
      start: 9,
    })
  })

  it('ignores plain words and finished references', () => {
    expect(findReferenceQuery('Hello there', 11)).toBeNull()
    expect(findReferenceQuery('https://example.com', 19)).toBeNull()
    expect(findReferenceQuery('//Price ', 8)).toBeNull()
  })
})

describe('insertReference', () => {
  it('replaces the typed query with the full name and moves the caret after it', () => {
    const text = 'Use //Pri now'
    const found = findReferenceQuery(text, 9)
    expect(found).not.toBeNull()
    if (!found) return
    expect(insertReference(text, found, 9, 'Price list')).toEqual({
      text: 'Use //Price list  now',
      caret: 17,
    })
  })
})

describe('filterNames', () => {
  it('keeps names that contain the query, ignoring case', () => {
    expect(filterNames(['Price list', 'Holidays'], 'PRI')).toEqual(['Price list'])
    expect(filterNames(['Price list', 'Holidays'], '')).toEqual(['Price list', 'Holidays'])
  })
})
