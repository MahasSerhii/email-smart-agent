'use client'

import type { ReactNode } from 'react'

import { Hide, Show } from '@design-system'
import {
  AVATAR,
  EMAIL_BODY,
  MESSAGE_CARD,
  MESSAGE_HEAD,
  ORIGINAL_TEXT,
} from '@design-system/styles/email.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { TranslationResult } from '@components/TranslationResult/TranslationResult'
import { useI18n } from '@contexts/I18nContext'
import type { EmailDetailHead, TranslationView } from '@generated/openapi'
import { formatDateTime, formatSender, senderInitials } from '@utils/email-format'

const noop = () => undefined

export type MessageCardProps = {
  email: EmailDetailHead
  toolbar: ReactNode
  isHidden: boolean
  isRevealed: boolean
  translation?: TranslationView | null
  onShowOriginal?: () => void
}

export const MessageCard = ({
  email,
  toolbar,
  isHidden,
  isRevealed,
  translation = null,
  onShowOriginal,
}: MessageCardProps) => {
  const { locale, t } = useI18n()
  return (
    <article className={MESSAGE_CARD}>
      <div className={MESSAGE_HEAD}>
        <span aria-hidden="true" className={AVATAR}>
          {senderInitials(email.sender)}
        </span>
        <strong className="min-w-0 flex-1 truncate text-sm">{formatSender(email.sender)}</strong>
        <time dateTime={email.receivedAt} className={TEXT_MUTED}>
          {formatDateTime(email.receivedAt, locale)}
        </time>
      </div>
      <Show when={isHidden}>
        <p className={TEXT_MUTED}>{t('message.hidden')}</p>
      </Show>
      <Show when={translation && onShowOriginal}>
        {() => <TranslationResult onShowOriginal={onShowOriginal ?? noop} />}
      </Show>
      <Hide when={isHidden}>
        <Show
          when={translation}
          fallback={
            <div className={isRevealed ? `${EMAIL_BODY} ${ORIGINAL_TEXT}` : EMAIL_BODY}>
              {email.body}
            </div>
          }
        >
          {(current) => (
            <div className={EMAIL_BODY}>
              <strong>{current.subject}</strong>
              {'\n\n'}
              {current.body}
            </div>
          )}
        </Show>
      </Hide>
      {toolbar}
    </article>
  )
}
