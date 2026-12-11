'use client'

import { useCallback, useMemo } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  CommentIcon,
  PaperclipIcon,
  Show,
  SpamIcon,
  StarIcon,
  TrashIcon,
  UndoIcon,
} from '@design-system'
import { MIN_WIDTH_ZERO } from '@design-system/styles/app.styles'
import { inboxItemVariants } from '@design-system/styles/email.styles'
import { BETWEEN_START } from '@design-system/styles/layout.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { EmailBadges } from '@components/EmailBadges/EmailBadges'
import { LabelBadge } from '@components/LabelBadge/LabelBadge'
import { EmailView } from '@constants/api.enums'
import { SUMMARY_MAX_LENGTH } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView } from '@generated/openapi'
import type { EmailFlags } from '@requests/emails.requests'
import { formatDateTime, formatSender, truncate } from '@utils/email-format'

export type EmailListItemProps = {
  email: EmailSummary
  view: EmailView
  labels: LabelView[]
  onSelect: (id: string) => void
  onRemove: (id: string) => Promise<void>
  onTrash: (id: string) => Promise<void>
  onRestore: (id: string) => Promise<void>
  onFlag: (id: string, flags: EmailFlags) => Promise<void>
}

export const EmailListItem = ({
  email,
  view,
  labels,
  onSelect,
  onRemove,
  onTrash,
  onRestore,
  onFlag,
}: EmailListItemProps) => {
  const { t, locale } = useI18n()
  const select = useCallback(() => onSelect(email.id), [onSelect, email.id])
  const remove = useCallback(() => onRemove(email.id), [onRemove, email.id])
  const trash = useCallback(() => onTrash(email.id), [onTrash, email.id])
  const restore = useCallback(() => onRestore(email.id), [onRestore, email.id])
  const star = useCallback(
    () => onFlag(email.id, { starred: !email.starred }),
    [onFlag, email.id, email.starred],
  )
  const markSpam = useCallback(
    () => onFlag(email.id, { spam: !email.spam }),
    [onFlag, email.id, email.spam],
  )
  const emailLabels = useMemo(
    () => labels.filter((label) => email.labelIds.includes(label.id)),
    [labels, email.labelIds],
  )
  const isTrashed = view === EmailView.Trash

  return (
    <li className={BETWEEN_START}>
      <Show when={!isTrashed}>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.IconRound}
          aria-label={email.starred ? t('inbox.unstar') : t('inbox.star')}
          aria-pressed={email.starred}
          onClick={star}
        >
          <StarIcon className={`size-4 ${email.starred ? 'fill-current text-warning' : ''}`} />
        </Button>
      </Show>
      <button
        type="button"
        onClick={select}
        className={`${inboxItemVariants()} ${MIN_WIDTH_ZERO} flex-1 cursor-pointer`}
      >
        <span className="truncate font-medium">{truncate(email.subject, SUMMARY_MAX_LENGTH)}</span>
        <span className={`${TEXT_MUTED} truncate`}>
          {formatSender(email.sender)} · {formatDateTime(email.receivedAt, locale)}
        </span>
        <EmailBadges
          category={email.category}
          urgency={email.urgency}
          language={email.language}
          injectionSuspected={email.injectionSuspected}
          runStatus={email.runStatus}
          draftStatus={email.draftStatus}
        />
        <Show when={emailLabels.length > 0 || email.commentCount > 0 || email.attachmentCount > 0}>
          <span className="flex flex-wrap items-center gap-1.5">
            {emailLabels.map((label) => (
              <LabelBadge key={label.id} label={label} />
            ))}
            <Show when={email.attachmentCount > 0}>
              <span className={`${TEXT_MUTED} inline-flex items-center gap-1`}>
                <PaperclipIcon className="size-3.5" />
                {email.attachmentCount}
              </span>
            </Show>
            <Show when={email.commentCount > 0}>
              <span className={`${TEXT_MUTED} inline-flex items-center gap-1`}>
                <CommentIcon className="size-3.5" />
                {email.commentCount}
              </span>
            </Show>
          </span>
        </Show>
      </button>
      <Show when={!isTrashed}>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.IconRound}
          aria-label={email.spam ? t('inbox.notSpam') : t('inbox.spam')}
          aria-pressed={email.spam}
          onClick={markSpam}
        >
          <SpamIcon className={`size-4 ${email.spam ? 'text-danger' : ''}`} />
        </Button>
      </Show>
      <Show when={isTrashed}>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.IconRound}
          aria-label={t('inbox.restore', { subject: email.subject })}
          onClick={restore}
        >
          <UndoIcon className="size-4" />
        </Button>
      </Show>
      <Button
        variant={ButtonVariant.Ghost}
        size={ButtonSize.IconRound}
        aria-label={t(isTrashed ? 'inbox.deleteForever' : 'inbox.delete', {
          subject: email.subject,
        })}
        onClick={isTrashed ? remove : trash}
      >
        <TrashIcon className="size-4" />
      </Button>
    </li>
  )
}
