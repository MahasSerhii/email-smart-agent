const MARKUP = /<\/?[a-z][a-z0-9-]*(\s[^>]*)?\/?>|<!doctype/i

export const hasMarkup = (text: string): boolean => MARKUP.test(text)

export const isRiskyContent = (body: string, attachmentCount: number): boolean =>
  attachmentCount > 0 || hasMarkup(body)
