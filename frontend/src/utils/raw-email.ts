export interface EmailParts {
  from: string
  subject: string
  body: string
}

const HEADER_BREAKS = /[\r\n]+/g

const singleLine = (text: string): string => text.replace(HEADER_BREAKS, ' ').trim()

export const buildRawEmail = ({ from, subject, body }: EmailParts): string =>
  [`From: ${singleLine(from)}`, `Subject: ${singleLine(subject)}`, '', body.trim()].join('\n')

export const isEmailPartsComplete = ({ from, subject, body }: EmailParts): boolean =>
  singleLine(from) !== '' && singleLine(subject) !== '' && body.trim() !== ''
