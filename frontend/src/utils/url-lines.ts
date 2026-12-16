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

const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i

export const withScheme = (text: string): string => {
  const value = text.trim()
  if (value === '' || SCHEME.test(value)) return value
  return `https://${value.replace(/^\/\//, '')}`
}

const HTTP_URL = /^https?:\/\/\S+$/i

export const isHttpUrl = (text: string): boolean => HTTP_URL.test(text.trim())
