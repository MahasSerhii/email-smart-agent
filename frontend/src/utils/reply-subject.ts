const REPLY_PREFIX = /^re:\s*/i

export const replySubject = (subject: string): string =>
  REPLY_PREFIX.test(subject) ? subject : `Re: ${subject}`
