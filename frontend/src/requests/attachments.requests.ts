import { API_ROUTES } from '@constants/api.constants'
import { FILES_FIELD } from '@constants/app.constants'
import type { AttachmentList } from '@generated/openapi'
import { zAttachmentList } from '@generated/openapi/zod.gen'

import { post, remove } from './http'

export const addAttachments = (emailId: string, files: File[]): Promise<AttachmentList> => {
  const body = new FormData()
  files.forEach((file) => body.append(FILES_FIELD, file, file.name))
  return post(API_ROUTES.emailAttachments(emailId), zAttachmentList, body)
}

export const deleteAttachment = (id: string): Promise<void> => remove(API_ROUTES.attachment(id))
