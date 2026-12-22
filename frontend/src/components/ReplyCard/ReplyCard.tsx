'use client'

import type { ReactNode } from 'react'

import { AVATAR, MESSAGE_CARD, MESSAGE_HEAD } from '@design-system/styles/email.styles'
import { REPLY_CARD } from '@design-system/styles/reply.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { useI18n } from '@contexts/I18nContext'

export type ReplyCardProps = {
  toAddress: string
  badges?: ReactNode
  time?: ReactNode
  notes?: ReactNode
  children: ReactNode
}

export const ReplyCard = ({ toAddress, badges, time, notes, children }: ReplyCardProps) => {
  const { t } = useI18n()
  return (
    <article className={`${MESSAGE_CARD} ${REPLY_CARD}`}>
      <div className={MESSAGE_HEAD}>
        <span aria-hidden="true" className={AVATAR}>
          {t('reply.initials')}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <strong className="truncate text-sm">{t('reply.you')}</strong>
          <span className={`${TEXT_MUTED} truncate`}>{t('reply.to', { address: toAddress })}</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {badges}
          {time}
        </div>
      </div>
      {children}
      {notes}
    </article>
  )
}
