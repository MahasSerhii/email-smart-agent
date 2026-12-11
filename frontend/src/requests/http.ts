import type { z } from 'zod'

import { zErrorBody } from '@generated/openapi/zod.gen'
import { SESSION_HEADER } from '@constants/api.constants'
import { API_URL } from '@constants/app.constants'
import { getSessionId } from '@utils/session'

import { ApiError } from './api-error'

export enum HttpMethod {
  Get = 'GET',
  Post = 'POST',
  Put = 'PUT',
  Patch = 'PATCH',
  Delete = 'DELETE',
}

export type RequestBody = object | FormData

export interface RequestOptions {
  headers?: Record<string, string>
  signal?: AbortSignal
}

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const toApiError = async (response: Response): Promise<ApiError> => {
  const parsed = zErrorBody.safeParse(await response.json().catch(() => null))
  if (!parsed.success) {
    return new ApiError({
      code: null,
      message: response.statusText,
      status: response.status,
      url: response.url,
    })
  }
  const { code, message, fields, requestId } = parsed.data.error
  return new ApiError({
    code,
    message,
    fields: fields ?? undefined,
    status: response.status,
    requestId,
    url: response.url,
  })
}

const encodeBody = (
  body?: RequestBody,
): { payload?: BodyInit; headers: Record<string, string> } => {
  if (body === undefined) return { headers: {} }
  if (body instanceof FormData) return { payload: body, headers: {} }
  return { payload: JSON.stringify(body), headers: JSON_HEADERS }
}

const toInit = (
  method: HttpMethod,
  body?: RequestBody,
  options: RequestOptions = {},
): RequestInit => {
  const { payload, headers } = encodeBody(body)
  return {
    method,
    headers: { [SESSION_HEADER]: getSessionId(), ...headers, ...options.headers },
    body: payload,
    signal: options.signal,
  }
}

export const send = async (path: string, init: RequestInit): Promise<Response> => {
  const response = await fetch(`${API_URL}${path}`, init)
  if (!response.ok) throw await toApiError(response)
  return response
}

const sendAndParse = async <Schema extends z.ZodType>(
  method: HttpMethod,
  path: string,
  schema: Schema,
  body?: RequestBody,
  options?: RequestOptions,
): Promise<z.infer<Schema>> => {
  const response = await send(path, toInit(method, body, options))
  return schema.parse(await response.json())
}

export const get = <Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  options?: RequestOptions,
): Promise<z.infer<Schema>> => sendAndParse(HttpMethod.Get, path, schema, undefined, options)

export const post = <Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  body: RequestBody,
  options?: RequestOptions,
): Promise<z.infer<Schema>> => sendAndParse(HttpMethod.Post, path, schema, body, options)

export const put = <Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  body: RequestBody,
  options?: RequestOptions,
): Promise<z.infer<Schema>> => sendAndParse(HttpMethod.Put, path, schema, body, options)

export const postVoid = async (
  path: string,
  body: RequestBody,
  options?: RequestOptions,
): Promise<void> => {
  await send(path, toInit(HttpMethod.Post, body, options))
}

export const remove = async (path: string, options?: RequestOptions): Promise<void> => {
  await send(path, toInit(HttpMethod.Delete, undefined, options))
}

export const patch = <Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  body: RequestBody,
  options?: RequestOptions,
): Promise<z.infer<Schema>> => sendAndParse(HttpMethod.Patch, path, schema, body, options)

export const patchVoid = async (
  path: string,
  body: RequestBody,
  options?: RequestOptions,
): Promise<void> => {
  await send(path, toInit(HttpMethod.Patch, body, options))
}
