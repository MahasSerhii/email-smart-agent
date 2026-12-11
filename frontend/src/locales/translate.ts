import { Locale } from '@constants/api.enums'
import { en, type MessageKey } from './en'
import { cs } from './cs'
import { de } from './de'
import { uk } from './uk'

export type MessageParams = Record<string, string | number>
export type Translator = (key: MessageKey, params?: MessageParams) => string

const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  [Locale.En]: en,
  [Locale.Uk]: uk,
  [Locale.Cs]: cs,
  [Locale.De]: de,
}
const PLACEHOLDER_PATTERN = /\{(\w+)\}/g

export const createTranslator =
  (locale: Locale): Translator =>
  (key, params) => {
    const template = MESSAGES[locale][key]
    if (!params) return template
    return template.replace(PLACEHOLDER_PATTERN, (match, name: string) =>
      name in params ? String(params[name]) : match,
    )
  }
