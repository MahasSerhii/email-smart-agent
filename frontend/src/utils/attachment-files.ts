import {
  ATTACHMENT_EXTENSIONS,
  ATTACHMENT_MAX_BYTES,
  BYTES_PER_KB,
  MAX_ATTACHMENTS,
} from '@constants/app.constants'
import type { MessageKey } from '@locales'

export interface AttachmentCheck {
  accepted: File[]
  error: MessageKey | null
}

const hasAllowedExtension = (file: Pick<File, 'name'>): boolean => {
  const name = file.name.toLowerCase()
  return ATTACHMENT_EXTENSIONS.some((extension) => name.endsWith(extension))
}

export const checkAttachments = (incoming: File[], existingCount: number): AttachmentCheck => {
  if (incoming.some((file) => !hasAllowedExtension(file))) {
    return { accepted: [], error: 'attachments.unsupported' }
  }
  if (incoming.some((file) => file.size > ATTACHMENT_MAX_BYTES)) {
    return { accepted: [], error: 'attachments.tooLarge' }
  }
  if (existingCount + incoming.length > MAX_ATTACHMENTS) {
    return { accepted: [], error: 'attachments.tooMany' }
  }
  return { accepted: incoming, error: null }
}

export const formatFileSize = (bytes: number): string =>
  bytes < BYTES_PER_KB * BYTES_PER_KB
    ? `${Math.max(1, Math.round(bytes / BYTES_PER_KB))} KB`
    : `${(bytes / (BYTES_PER_KB * BYTES_PER_KB)).toFixed(1)} MB`
