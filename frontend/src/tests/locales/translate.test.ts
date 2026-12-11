import { Locale } from '@constants/api.enums'
import { createTranslator } from '@locales/translate'

describe('createTranslator', () => {
  it('replaces placeholders', () => {
    expect(createTranslator(Locale.En)('outbox.to', { address: 'a@b.cz' })).toBe('To: a@b.cz')
  })

  it('keeps unknown placeholders intact', () => {
    expect(createTranslator(Locale.En)('outbox.to', { other: 1 })).toBe('To: {address}')
  })

  it('translates to the selected locale', () => {
    expect(createTranslator(Locale.Uk)('inbox.title')).toBe('Вхідні')
  })
})
