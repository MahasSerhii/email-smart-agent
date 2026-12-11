import { MAX_REFERENCE_URLS } from '@constants/app.constants'

export const parseUrlLines = (text: string): string[] => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
  return [...new Set(lines)]
}

export const hasTooManyUrls = (text: string): boolean =>
  parseUrlLines(text).length > MAX_REFERENCE_URLS
