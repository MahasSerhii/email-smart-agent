'use client'

import { useCallback, useState } from 'react'

import { Button, ButtonVariant, FormField, Show, STACK, TEXT_MUTED, UndoIcon } from '@design-system'
import { ACTION_ROW, DRAFT_FIELD } from '@design-system/styles/email.styles'

import { DictatedTextarea } from '@components/DictatedTextarea/DictatedTextarea'
import { useI18n } from '@contexts/I18nContext'
import { AutosaveState, useDraftAutosave } from '@hooks/useDraftAutosave'
import type { MessageKey } from '@locales'
import type { DraftView } from '@generated/openapi'
import { isDraftChanged } from '@utils/draft-text'

const SAVE_NOTES: Record<AutosaveState, MessageKey | null> = {
  [AutosaveState.Idle]: null,
  [AutosaveState.Saving]: 'review.autosave.saving',
  [AutosaveState.Saved]: 'review.autosave.saved',
  [AutosaveState.Failed]: 'review.autosave.failed',
}

export type DraftEditorProps = {
  draft: DraftView
  maxLength: number
  onApprove: (body: string | null) => Promise<void>
  onSave: (body: string) => Promise<void>
  onReject: () => Promise<void>
  onRegenerate: () => Promise<void>
  isRegenerating: boolean
}

export const DraftEditor = ({
  draft,
  maxLength,
  onApprove,
  onSave,
  onReject,
  onRegenerate,
  isRegenerating,
}: DraftEditorProps) => {
  const { t } = useI18n()
  const [body, setBody] = useState(draft.body)
  const changed = isDraftChanged(draft.originalBody, body)
  const autosave = useDraftAutosave({ value: body, saved: draft.body, onSave })
  const isEmpty = body.trim() === ''

  const approve = useCallback(() => onApprove(changed ? body : null), [onApprove, changed, body])
  const restore = useCallback(() => setBody(draft.originalBody), [draft.originalBody])

  return (
    <div className={STACK}>
      <FormField
        id={`draft-${draft.id}`}
        label={t('review.draftSubject', { subject: draft.subject })}
        hint={t('review.draftHint')}
      >
        <DictatedTextarea
          id={`draft-${draft.id}`}
          className={DRAFT_FIELD}
          value={body}
          maxLength={maxLength}
          onValueChange={setBody}
        />
      </FormField>
      <div className={ACTION_ROW}>
        <Button disabled={isEmpty} onClick={approve}>
          {changed ? t('review.approveEdited') : t('review.approve')}
        </Button>
        <Button variant={ButtonVariant.Danger} onClick={onReject}>
          {t('review.reject')}
        </Button>
        <Button variant={ButtonVariant.Outline} loading={isRegenerating} onClick={onRegenerate}>
          <UndoIcon className="size-4" />
          {t('review.regenerate')}
        </Button>
        <Show when={changed}>
          <Button variant={ButtonVariant.Ghost} onClick={restore}>
            {t('review.restore')}
          </Button>
        </Show>
        <Show when={SAVE_NOTES[autosave.state]}>
          {(key) => (
            <span role="status" className={TEXT_MUTED}>
              {t(key)}
            </span>
          )}
        </Show>
      </div>
    </div>
  )
}
