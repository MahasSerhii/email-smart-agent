'use client'

import { useCallback, useMemo } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  Checkbox,
  CommentIcon,
  PaperclipIcon,
  Show,
  Spinner,
  SpamIcon,
  StarIcon,
  TrashIcon,
  UndoIcon,
  cn,
} from '@design-system'
import {
  LIST_ITEM_BUTTON,
  LIST_ROW,
  LIST_ROW_PROCESSING,
  LIST_ROW_SELECTED,
  PROCESSING_NOTE,
  ROW_ACTIONS,
  ROW_LEADING,
} from '@design-system/styles/email.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { ConfirmDeleteDialog } from '@components/ConfirmDeleteDialog/ConfirmDeleteDialog'
import { EmailBadges } from '@components/EmailBadges/EmailBadges'
import { LabelBadge } from '@components/LabelBadge/LabelBadge'
import { type BadgeKey, EmailView } from '@constants/api.enums'
import { SUMMARY_MAX_LENGTH } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView } from '@generated/openapi'
import { useConfirmDelete } from '@hooks/useConfirmDelete'
import type { EmailFlags } from '@requests/emails.requests'
import { isRunInProgress } from '@utils/run-state'
import { formatDateTime, formatSender, truncate } from '@utils/email-format'

export type EmailListItemProps = {
  email: EmailSummary
  view: EmailView
  labels: LabelView[]
  hiddenBadges?: ReadonlySet<BadgeKey>
  checked?: boolean
  onToggle?: (id: string) => void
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
  hiddenBadges,
  checked = false,
  onToggle,
  onSelect,
  onRemove,
  onTrash,
  onRestore,
  onFlag,
}: EmailListItemProps) => {
  const { t, locale } = useI18n()
  const select = useCallback(() => onSelect(email.id), [onSelect, email.id])
  const restore = useCallback(() => onRestore(email.id), [onRestore, email.id])
  const toggle = useCallback(() => onToggle?.(email.id), [onToggle, email.id])
  const star = useCallback(
    () => onFlag(email.id, { starred: !email.starred }),
    [onFlag, email.id, email.starred],
  )
  const markSpam = useCallback(
    () => onFlag(email.id, { spam: !email.spam }),
    [onFlag, email.id, email.spam],
  )
  const emailLabels = useMemo(
    () => labels.filter((label) => label.showInList && email.labelIds.includes(label.id)),
    [labels, email.labelIds],
  )
  const isTrashed = view === EmailView.Trash
  const confirmDelete = useConfirmDelete(isTrashed ? onRemove : onTrash)
  const askDelete = useCallback(() => confirmDelete.request(email.id), [confirmDelete, email.id])
  const isProcessing = isRunInProgress(email.runStatus)

  return (
    <li
      className={cn(LIST_ROW, isProcessing && LIST_ROW_PROCESSING, checked && LIST_ROW_SELECTED)}
      aria-busy={isProcessing}
    >
      <div className={ROW_LEADING}>
        <Show when={onToggle !== undefined}>
          <span className="flex size-9 items-center justify-center">
            <Checkbox
              checked={checked}
              label={t('bulk.selectEmail', { subject: email.subject })}
              onChange={toggle}
            />
          </span>
        </Show>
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
      </div>
      <button type="button" onClick={select} className={LIST_ITEM_BUTTON}>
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
          threadStatus={email.threadStatus}
          outboxStatus={email.outboxStatus}
          outboxSendAt={email.outboxSendAt}
          hidden={hiddenBadges}
        />
        <Show when={isProcessing}>
          <span role="status" className={PROCESSING_NOTE}>
            <Spinner />
            {t('inbox.processing')}
          </span>
        </Show>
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
      <div className={ROW_ACTIONS}>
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
          onClick={askDelete}
        >
          <TrashIcon className="size-4" />
        </Button>
      </div>
      <ConfirmDeleteDialog
        state={confirmDelete}
        message={isTrashed ? 'confirm.message.emailForever' : 'confirm.message.emailTrash'}
        subject={email.subject}
      />
    </li>
  )
}
