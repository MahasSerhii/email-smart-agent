import type { Locale } from '@constants/api.enums'

import { formatDateTime } from './email-format'

const FORWARD_PREFIX = 'Fwd: '
const QUOTE_HEADER = '---------- Forwarded message ----------'

export interface ForwardableEmail {
  sender: string
  subject: string
  receivedAt: string
  body: string
}

export interface ForwardDraft {
  subject: string
  body: string
}

export const forwardSubject = (subject: string): string =>
  subject.toLowerCase().startsWith(FORWARD_PREFIX.toLowerCase())
    ? subject
    : `${FORWARD_PREFIX}${subject}`

export const buildForwardDraft = (email: ForwardableEmail, locale: Locale): ForwardDraft => ({
  subject: forwardSubject(email.subject),
  body: [
    '',
    '',
    QUOTE_HEADER,
    `From: ${email.sender}`,
    `Date: ${formatDateTime(email.receivedAt, locale)}`,
    `Subject: ${email.subject}`,
    '',
    email.body,
  ].join('\n'),
})
