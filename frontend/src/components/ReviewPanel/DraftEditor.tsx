'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonVariant,
  DictationButton,
  FormField,
  Show,
  STACK,
  Textarea,
} from '@design-system'
import { ACTION_ROW, DRAFT_FIELD } from '@design-system/styles/email.styles'
import { ROW_BETWEEN } from '@design-system/styles/layout.styles'

import { useI18n } from '@contexts/I18nContext'
import type { DraftView } from '@generated/openapi'
import { useDictationProps } from '@hooks/useDictationProps'
import { appendDictation, isDraftChanged } from '@utils/draft-text'

export type DraftEditorProps = {
  draft: DraftView
  maxLength: number
  onApprove: (body: string | null) => Promise<void>
  onReject: () => Promise<void>
}

export const DraftEditor = ({ draft, maxLength, onApprove, onReject }: DraftEditorProps) => {
  const { t } = useI18n()
  const dictation = useDictationProps()
  const [body, setBody] = useState(draft.body)
  const changed = isDraftChanged(draft.body, body)
  const isEmpty = body.trim() === ''

  const change = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => {
    setBody(event.target.value)
  }, [])
  const addDictation = useCallback(
    (text: string) => setBody((current) => appendDictation(current, text)),
    [],
  )
  const approve = useCallback(() => onApprove(changed ? body : null), [onApprove, changed, body])
  const restore = useCallback(() => setBody(draft.body), [draft.body])

  return (
    <div className={STACK}>
      <FormField
        id={`draft-${draft.id}`}
        label={t('review.draftSubject', { subject: draft.subject })}
        hint={t('review.draftHint')}
      >
        <div className={ROW_BETWEEN}>
          <Textarea
            id={`draft-${draft.id}`}
            className={DRAFT_FIELD}
            value={body}
            maxLength={maxLength}
            onChange={change}
          />
          <DictationButton
            language={dictation.language}
            labels={dictation.labels}
            transcribe={dictation.transcribe}
            onTranscript={addDictation}
          />
        </div>
      </FormField>
      <div className={ACTION_ROW}>
        <Button disabled={isEmpty} onClick={approve}>
          {changed ? t('review.approveEdited') : t('review.approve')}
        </Button>
        <Button variant={ButtonVariant.Danger} onClick={onReject}>
          {t('review.reject')}
        </Button>
        <Show when={changed}>
          <Button variant={ButtonVariant.Ghost} onClick={restore}>
            {t('review.restore')}
          </Button>
        </Show>
      </div>
    </div>
  )
}
