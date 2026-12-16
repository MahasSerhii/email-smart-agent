import type { Locale } from '@constants/api.enums'

import { formatDateTime } from './email-format'

export interface ShareableEmail {
  sender: string
  subject: string
  receivedAt: string
  body: string
}

export const buildShareText = (email: ShareableEmail, locale: Locale): string =>
  [
    email.subject,
    `From: ${email.sender}`,
    `Date: ${formatDateTime(email.receivedAt, locale)}`,
    '',
    email.body,
  ].join('\n')
