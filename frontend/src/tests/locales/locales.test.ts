import { Locale } from '@constants/api.enums'
import { en } from '@locales/en'
import { createTranslator, type MessageParams } from '@locales/translate'

const KEYS = Object.keys(en) as (keyof typeof en)[]
const PLACEHOLDER = /\{(\w+)\}/g
const placeholdersOf = (text: string): string[] =>
  [...text.matchAll(PLACEHOLDER)].map((m) => m[1] ?? '').sort()

describe.each(Object.values(Locale))('locale %s', (locale) => {
  const t = createTranslator(locale)

  it('translates every key', () => {
    KEYS.forEach((key) => expect(t(key).trim()).not.toBe(''))
  })

  it('keeps the same {placeholders} as English', () => {
    KEYS.forEach((key) => expect(placeholdersOf(t(key))).toEqual(placeholdersOf(en[key])))
  })

  it('fills placeholders', () => {
    const params: MessageParams = { ms: 3 }
    expect(t('step.toolMeta', params)).toContain('3')
  })
})
