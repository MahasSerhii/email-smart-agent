'use client'

import { useCallback } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  Show,
  SpamIcon,
  StarIcon,
  UndoIcon,
} from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'

import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'

export type EmailActionsProps = {
  email: EmailSummary
  actions: ReturnType<typeof useInboxActions>
}

export const EmailActions = ({ email, actions }: EmailActionsProps) => {
  const { t } = useI18n()
  const { flag, restore } = actions
  const isTrashed = email.trashedAt !== null
  const toggleStar = useCallback(
    () => flag.run(email.id, { starred: !email.starred }),
    [flag, email.id, email.starred],
  )
  const toggleSpam = useCallback(
    () => flag.run(email.id, { spam: !email.spam }),
    [flag, email.id, email.spam],
  )
  const restoreEmail = useCallback(() => restore.run(email.id), [restore, email.id])
  const starLabel = email.starred ? t('inbox.unstar') : t('inbox.star')
  const spamLabel = email.spam ? t('inbox.notSpam') : t('inbox.spam')

  return (
    <div className={ACTION_ROW}>
      <Show when={!isTrashed}>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.IconRound}
          aria-pressed={email.starred}
          aria-label={starLabel}
          title={starLabel}
          disabled={flag.isPending}
          onClick={toggleStar}
        >
          <StarIcon className={`size-4 ${email.starred ? 'fill-current text-warning' : ''}`} />
        </Button>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.IconRound}
          aria-pressed={email.spam}
          aria-label={spamLabel}
          title={spamLabel}
          disabled={flag.isPending}
          onClick={toggleSpam}
        >
          <SpamIcon className={`size-4 ${email.spam ? 'text-danger' : ''}`} />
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
  )
}
