'use client'

import { useCallback } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  Show,
  SpamIcon,
  StarIcon,
  TrashIcon,
  UndoIcon,
} from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import { LABEL_PICKER_ROW } from '@design-system/styles/label.styles'

import { LabelBadge } from '@components/LabelBadge/LabelBadge'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'

export type EmailActionsProps = {
  email: EmailSummary
  labels: LabelView[]
  actions: ReturnType<typeof useInboxActions>
}

export const EmailActions = ({ email, labels, actions }: EmailActionsProps) => {
  const { t } = useI18n()
  const { flag, trash, restore } = actions
  const isTrashed = email.trashedAt !== null
  const toggleStar = useCallback(
    () => flag.run(email.id, { starred: !email.starred }),
    [flag, email.id, email.starred],
  )
  const toggleSpam = useCallback(
    () => flag.run(email.id, { spam: !email.spam }),
    [flag, email.id, email.spam],
  )
  const toggleLabel = useCallback(
    (labelId: string) => {
      const next = email.labelIds.includes(labelId)
        ? email.labelIds.filter((id) => id !== labelId)
        : [...email.labelIds, labelId]
      return flag.run(email.id, { labelIds: next })
    },
    [flag, email.id, email.labelIds],
  )
  const moveToTrash = useCallback(() => trash.run(email.id), [trash, email.id])
  const restoreEmail = useCallback(() => restore.run(email.id), [restore, email.id])

  return (
    <div className="flex flex-col gap-2">
      <div className={ACTION_ROW}>
        <Show when={!isTrashed}>
          <Button
            variant={ButtonVariant.Outline}
            size={ButtonSize.Sm}
            aria-pressed={email.starred}
            disabled={flag.isPending}
            onClick={toggleStar}
          >
            <StarIcon className={`size-4 ${email.starred ? 'fill-current text-warning' : ''}`} />
            {email.starred ? t('inbox.unstar') : t('inbox.star')}
          </Button>
          <Button
            variant={ButtonVariant.Outline}
            size={ButtonSize.Sm}
            aria-pressed={email.spam}
            disabled={flag.isPending}
            onClick={toggleSpam}
          >
            <SpamIcon className={`size-4 ${email.spam ? 'text-danger' : ''}`} />
            {email.spam ? t('inbox.notSpam') : t('inbox.spam')}
          </Button>
          <Button
            variant={ButtonVariant.Outline}
            size={ButtonSize.Sm}
            loading={trash.isPending}
            onClick={moveToTrash}
          >
            <TrashIcon className="size-4" />
            {t('review.trash')}
          </Button>
        </Show>
        <Show when={isTrashed}>
          <Button
            variant={ButtonVariant.Outline}
            size={ButtonSize.Sm}
            loading={restore.isPending}
            onClick={restoreEmail}
          >
            <UndoIcon className="size-4" />
            {t('review.restoreEmail')}
          </Button>
        </Show>
      </div>
      <Show when={labels.length > 0}>
        <div className={LABEL_PICKER_ROW} aria-label={t('review.labels')}>
          {labels.map((label) => (
            <LabelBadge
              key={label.id}
              label={label}
              selected={email.labelIds.includes(label.id)}
              onClick={toggleLabel}
            />
          ))}
        </div>
      </Show>
    </div>
  )
}
