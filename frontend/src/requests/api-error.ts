import type { MessageKey } from '@locales'
import type { ErrorCode, FieldErrorBody } from '@generated/openapi'

const REFERENCE_SEPARATOR = ' · '
const REQUEST_ID_LENGTH = 8
const NETWORK_REFERENCE = 'NETWORK'

export interface ApiErrorInit {
  code: ErrorCode | null
  message: string
  fields?: FieldErrorBody[]
  status?: number | null
  requestId?: string | null
  url?: string | null
}

export class ApiError extends Error {
  readonly code: ErrorCode | null
  readonly fields: FieldErrorBody[]
  readonly status: number | null
  readonly requestId: string | null
  readonly url: string | null

  constructor({
    code,
    message,
    fields = [],
    status = null,
    requestId = null,
    url = null,
  }: ApiErrorInit) {
    super(message)
    this.code = code
    this.fields = fields
    this.status = status
    this.requestId = requestId
    this.url = url
  }
}

export const errorMessageKey = (error: Error): MessageKey => {
  if (error instanceof ApiError && error.code) return `error.${error.code}`
  if (error instanceof ApiError && error.status !== null) return 'error.unexpectedResponse'
  return 'error.network'
}

export const errorReference = (error: Error): string => {
  if (!(error instanceof ApiError))
    return [NETWORK_REFERENCE, error.message].join(REFERENCE_SEPARATOR)
  const parts = [error.status, error.code, error.url, error.requestId?.slice(0, REQUEST_ID_LENGTH)]
  const reference = parts
    .filter((part) => part !== null && part !== undefined)
    .join(REFERENCE_SEPARATOR)
  return reference || [NETWORK_REFERENCE, error.message].join(REFERENCE_SEPARATOR)
}
