'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  PencilIcon,
  Show,
  STACK,
  Textarea,
  TrashIcon,
} from '@design-system'
import { ACTION_ROW, SECTION_TITLE } from '@design-system/styles/email.styles'
import { COMMENT_ITEM } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { COMMENT_MAX_LENGTH, MANAGER_TEXT_ROWS } from '@constants/app.constants'
import { ConfirmDeleteDialog } from '@components/ConfirmDeleteDialog/ConfirmDeleteDialog'
import { useI18n } from '@contexts/I18nContext'
import { useConfirmDelete } from '@hooks/useConfirmDelete'
import type { useEmailComments } from '@hooks/useEmailComments'
import { formatDateTime } from '@utils/email-format'

export type CommentsSectionProps = { comments: ReturnType<typeof useEmailComments> }

export const CommentsSection = ({ comments }: CommentsSectionProps) => {
  const { t, locale } = useI18n()
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const { add, edit, remove } = comments
  const busy = add.isPending || edit.isPending || remove.isPending
  const isEmpty = draft.trim() === ''

  const change = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setDraft(event.target.value),
    [],
  )
  const reset = useCallback(() => {
    setDraft('')
    setEditingId(null)
  }, [])
  const startEdit = useCallback(
    (id: string, body: string) => () => {
      setEditingId(id)
      setDraft(body)
    },
    [],
  )
  const confirmDelete = useConfirmDelete(remove.run)
  const save = useCallback(async () => {
    if (editingId) await edit.run(editingId, draft)
    else await add.run(draft)
    reset()
  }, [editingId, edit, add, draft, reset])

  return (
    <section className={STACK}>
      <h4 className={SECTION_TITLE}>{t('comments.title')}</h4>
      <Show when={comments.comments.length === 0}>
        <p className={TEXT_MUTED}>{t('comments.empty')}</p>
      </Show>
      <ul className={STACK}>
        {comments.comments.map((comment) => (
          <li key={comment.id} className={COMMENT_ITEM}>
            <p className="whitespace-pre-wrap break-words">{comment.body}</p>
            <div className="flex items-center justify-between gap-2">
              <span className={TEXT_MUTED}>{formatDateTime(comment.createdAt, locale)}</span>
              <span className="flex gap-1">
                <Button
                  variant={ButtonVariant.Ghost}
                  size={ButtonSize.IconRound}
                  aria-label={t('comments.edit')}
                  disabled={busy}
                  onClick={startEdit(comment.id, comment.body)}
                >
                  <PencilIcon className="size-4" />
                </Button>
                <Button
                  variant={ButtonVariant.Ghost}
                  size={ButtonSize.IconRound}
                  aria-label={t('comments.delete')}
                  disabled={busy}
                  onClick={confirmDelete.ask(comment.id)}
                >
                  <TrashIcon className="size-4" />
                </Button>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <Textarea
        aria-label={t('comments.placeholder')}
        rows={MANAGER_TEXT_ROWS}
        value={draft}
        maxLength={COMMENT_MAX_LENGTH}
        placeholder={t('comments.placeholder')}
        onChange={change}
      />
      <div className={ACTION_ROW}>
        <Button disabled={isEmpty} loading={add.isPending || edit.isPending} onClick={save}>
          {editingId ? t('comments.save') : t('comments.add')}
        </Button>
        <Show when={editingId}>
          <Button variant={ButtonVariant.Ghost} disabled={busy} onClick={reset}>
            {t('manage.cancel')}
          </Button>
        </Show>
      </div>
      <ConfirmDeleteDialog
        state={confirmDelete}
        message="confirm.message.comment"
        subject={comments.comments.find((item) => item.id === confirmDelete.targetId)?.body}
      />
    </section>
  )
}
