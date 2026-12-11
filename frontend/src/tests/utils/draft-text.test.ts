import { appendDictation, isDraftChanged, toNullable } from '@utils/draft-text'

describe('isDraftChanged', () => {
  it('ignores line endings and outer whitespace', () => {
    expect(isDraftChanged('Hello\nthere', ' Hello\r\nthere \n')).toBe(false)
  })

  it('detects a real edit', () => {
    expect(isDraftChanged('Hello', 'Hello there')).toBe(true)
  })
})

describe('toNullable', () => {
  it('turns blank text into null and trims the rest', () => {
    expect(toNullable('   ')).toBeNull()
    expect(toNullable('  keep it short ')).toBe('keep it short')
  })
})

describe('appendDictation', () => {
  it('starts the text with the transcript when empty', () => {
    expect(appendDictation('  ', ' hello ')).toBe('hello')
  })

  it('adds the transcript after the current text', () => {
    expect(appendDictation('Dear Jana, ', 'thank you')).toBe('Dear Jana, thank you')
  })

  it('keeps the text when nothing was heard', () => {
    expect(appendDictation('Dear Jana', '   ')).toBe('Dear Jana')
  })
})
