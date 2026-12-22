import type { RunStatus as ApiRunStatus } from '@generated/openapi'
import type { RunOptions } from '@requests/emails.requests'

import { Locale, RunStatus } from './api.enums'

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? ''
export const BACKEND_CHECK_INTERVAL_MS = 10_000
export const LOCALE_STORAGE_KEY = 'email-agent.locale'
export const SESSION_STORAGE_KEY = 'email-agent.session-id'
export const WELCOME_STORAGE_KEY = 'email-agent.welcome-done'
export const AUTOSAVE_DELAY_MS = 1500
export const SIGN_OFF_MAX_LENGTH = 200
export const CONTACT_EMAIL = 'magas.sergio@gmail.com'
export const FEEDBACK_EMAIL = CONTACT_EMAIL
export const FEEDBACK_STORAGE_KEY = 'email-agent.feedback'
export const FEEDBACK_RETRY_MS = 30_000
export const FEEDBACK_COMMENT_MAX_LENGTH = 1000
export const FEEDBACK_MAX_RATING = 5
const FEEDBACK_INTERVAL_MINUTES = 10
const MS_PER_MINUTE = 60_000
export const FEEDBACK_INTERVAL_MS = FEEDBACK_INTERVAL_MINUTES * MS_PER_MINUTE
export const AUDIO_FIELD = 'audio'
export const FILE_FIELD = 'file'
export const LANGUAGE_FIELD = 'language'
export const TONE_FIELD = 'toneId'
export const MAILBOX_FIELD = 'mailboxId'
export const INSTRUCTION_FIELD = 'instruction'
export const RAW_FIELD = 'raw'
export const FILES_FIELD = 'files'
export const MAX_ATTACHMENTS = 5
export const MAX_REFERENCE_URLS = 3
export const REFERENCE_URLS_FIELD = 'referenceUrls'
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024
export const ATTACHMENT_EXTENSIONS: readonly string[] = [
  '.pdf',
  '.docx',
  '.xlsx',
  '.txt',
  '.md',
  '.csv',
  '.json',
  '.log',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]
export const ATTACHMENT_ACCEPT = ATTACHMENT_EXTENSIONS.join(',')
export const BYTES_PER_KB = 1024
export const EML_ACCEPT = '.eml,message/rfc822'
export const EML_EXTENSION = '.eml'

export const POLL_INTERVAL_MS = 1500
export const SUMMARY_MAX_LENGTH = 90
export const DEFAULT_FETCH_DAYS = 7
export const OUTBOX_PREVIEW_LENGTH = 140
export const COMPOSER_ROWS = 6
export const DEFAULT_INSTRUCTION_MAX = 500
export const DEFAULT_DRAFT_MAX = 8000

export const IN_PROGRESS_RUN_STATUSES: readonly ApiRunStatus[] = [
  RunStatus.Queued,
  RunStatus.Running,
]

export const SPEECH_LANGUAGES: Record<Locale, string> = {
  [Locale.En]: 'en-US',
  [Locale.Uk]: 'uk-UA',
  [Locale.Cs]: 'cs-CZ',
  [Locale.De]: 'de-DE',
}

export const LOCALE_LABELS: Record<Locale, string> = {
  [Locale.En]: 'EN',
  [Locale.Uk]: 'UA',
  [Locale.Cs]: 'CS',
  [Locale.De]: 'DE',
}

export const LOCALE_NAMES: Record<Locale, string> = {
  [Locale.En]: 'English',
  [Locale.Uk]: 'Українська',
  [Locale.Cs]: 'Čeština',
  [Locale.De]: 'Deutsch',
}

export const AUTHOR_NAME = 'Serhii Mahas'
export const AUTHOR_SITE_URL = 'https://serhiimahas.com/'
export const BOOK_MEETING_URL = 'https://serhiimahas.com/?open=book'
export const AUTHOR_SITE_LABEL = 'serhiimahas.com'
export const COPYRIGHT_YEAR = 2026

export const DEFAULT_TONE_GUIDE_MAX = 200
export const DEFAULT_NAME_MAX = 60
export const COMMENT_MAX_LENGTH = 1000
export const PAGE_SIZE = 10
export const SOURCE_NAME_MAX_LENGTH = 120
export const SOURCE_TEXT_MAX_LENGTH = 20000
export const SOURCE_URL_MAX_LENGTH = 2000
export const POLICY_MAX_LENGTH = 4000
export const SEARCH_DEBOUNCE_MS = 300
export const AUTO_FETCH_INTERVAL_MS = 30_000
export const NEW_EMAIL_BODY_ROWS = 6
export const MANAGER_TEXT_ROWS = 2
export const NO_VALUE = ''

export const NO_RUN_OPTIONS: RunOptions = { toneId: null, instruction: null, referenceUrls: [] }
