import { API_ROUTES } from '@constants/api.constants'
import {
  FILE_FIELD,
  FILES_FIELD,
  INSTRUCTION_FIELD,
  MAILBOX_FIELD,
  RAW_FIELD,
  REFERENCE_URLS_FIELD,
  TONE_FIELD,
} from '@constants/app.constants'
import { EmailSort, EmailView, SortOrder } from '@constants/api.enums'
import type { CreatedEmails, EmailDetail, EmailList } from '@generated/openapi'
import { zCreatedEmails, zEmailDetail, zEmailList } from '@generated/openapi/zod.gen'

import { get, patchVoid, post, postVoid, remove } from './http'

export interface RunOptions {
  toneId: string | null
  instruction: string | null
  referenceUrls: string[]
  mailboxId?: string | null
}

export interface NewEmail extends RunOptions {
  raw: string
  files?: File[]
}

export interface EmailQuery {
  view: EmailView
  mailboxId: string | null
  labelId: string | null
  search: string
  sort: EmailSort
  order: SortOrder
}

export const DEFAULT_EMAIL_QUERY: EmailQuery = {
  view: EmailView.Inbox,
  mailboxId: null,
  labelId: null,
  search: '',
  sort: EmailSort.Received,
  order: SortOrder.Desc,
}

export interface EmailFlags {
  starred?: boolean
  spam?: boolean
  labelIds?: string[]
}

export const toQueryString = (query: EmailQuery): string => {
  const params = new URLSearchParams({ view: query.view, sort: query.sort, order: query.order })
  if (query.mailboxId) params.set('mailboxId', query.mailboxId)
  if (query.labelId) params.set('labelId', query.labelId)
  if (query.search.trim()) params.set('q', query.search.trim())
  return params.toString()
}

export const fetchEmails = (query: EmailQuery, signal?: AbortSignal): Promise<EmailList> =>
  get(`${API_ROUTES.emails}?${toQueryString(query)}`, zEmailList, { signal })

export const fetchEmail = (id: string, signal?: AbortSignal): Promise<EmailDetail> =>
  get(API_ROUTES.email(id), zEmailDetail, { signal })

const appendRunOptions = (body: FormData, options: RunOptions): void => {
  if (options.toneId) body.append(TONE_FIELD, options.toneId)
  if (options.mailboxId) body.append(MAILBOX_FIELD, options.mailboxId)
  if (options.instruction) body.append(INSTRUCTION_FIELD, options.instruction)
  options.referenceUrls.forEach((url) => body.append(REFERENCE_URLS_FIELD, url))
}

const composeBody = (email: NewEmail): FormData => {
  const body = new FormData()
  body.append(RAW_FIELD, email.raw)
  email.files?.forEach((file) => body.append(FILES_FIELD, file, file.name))
  appendRunOptions(body, email)
  return body
}

export const createEmail = (email: NewEmail): Promise<CreatedEmails> =>
  email.files && email.files.length > 0
    ? post(API_ROUTES.emailsCompose, zCreatedEmails, composeBody(email))
    : post(API_ROUTES.emails, zCreatedEmails, {
        raw: email.raw,
        toneId: email.toneId,
        mailboxId: email.mailboxId,
        instruction: email.instruction,
        referenceUrls: email.referenceUrls,
      })

export const uploadEmail = (file: File, options: RunOptions): Promise<CreatedEmails> => {
  const body = new FormData()
  body.append(FILE_FIELD, file, file.name)
  appendRunOptions(body, options)
  return post(API_ROUTES.emailsUpload, zCreatedEmails, body)
}

export const loadDemoEmails = (): Promise<CreatedEmails> =>
  post(API_ROUTES.emailsDemo, zCreatedEmails, {})

export const rerunEmail = (id: string, options: RunOptions): Promise<void> =>
  postVoid(API_ROUTES.emailRerun(id), options)

export const deleteEmail = (id: string): Promise<void> => remove(API_ROUTES.email(id))

export const trashEmail = (id: string): Promise<void> => postVoid(API_ROUTES.emailTrash(id), {})

export const restoreEmail = (id: string): Promise<void> => postVoid(API_ROUTES.emailRestore(id), {})

export const emptyTrash = (): Promise<void> => postVoid(API_ROUTES.emailsEmptyTrash, {})

export const updateEmailFlags = (id: string, flags: EmailFlags): Promise<void> =>
  patchVoid(API_ROUTES.email(id), flags)
