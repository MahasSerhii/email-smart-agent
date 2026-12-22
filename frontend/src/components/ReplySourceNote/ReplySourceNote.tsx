'use client'

import { Alert } from '@design-system'

import type { ReplySource } from '@constants/api.enums'
import { REPLY_SOURCE_NOTES } from '@constants/reply-source.constants'
import { useI18n } from '@contexts/I18nContext'

export type ReplySourceNoteProps = { source: ReplySource; sent: boolean }

export const ReplySourceNote = ({ source, sent }: ReplySourceNoteProps) => {
  const { t } = useI18n()
  const note = REPLY_SOURCE_NOTES[source]
  return (
    <Alert variant={note.variant}>
      <p className="font-medium">{t(note.title)}</p>
      <p>{t(sent ? note.sentBody : note.body)}</p>
    </Alert>
  )
}
