import type { JsonObject, JsonValue } from '@generated/openapi'

const SEPARATOR = ', '
const MAX_LENGTH = 120
const ELLIPSIS = '…'

const render = (value: JsonValue): string => {
  if (value === null) return 'null'
  if (typeof value === 'string') return value
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export const summarizeJson = (data: JsonObject, maxLength: number = MAX_LENGTH): string => {
  const text = Object.entries(data)
    .map(([key, value]) => `${key}: ${render(value)}`)
    .join(SEPARATOR)
  return text.length <= maxLength ? text : `${text.slice(0, maxLength - 1).trimEnd()}${ELLIPSIS}`
}
