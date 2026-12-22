'use client'

import { useCallback, useId, useState, type ChangeEvent } from 'react'

import { FEEDBACK_COMMENT_MAX_LENGTH, FEEDBACK_MAX_RATING } from '@constants/app.constants'
import type { FeedbackInput } from '@app-types/feedback.types'
import {
  Button,
  ButtonVariant,
  Checkbox,
  CHECKBOX_ROW,
  FormField,
  cn,
  ROW_BETWEEN_WRAP,
  STACK,
  StarRating,
  Textarea,
  TEXT_BODY,
  TEXT_MUTED,
} from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import { FEEDBACK_COMMENT } from '@design-system/styles/feedback.styles'

export type FeedbackFormProps = {
  onSend: (feedback: FeedbackInput) => void
  onLater: (neverShow: boolean) => void
}

export const FeedbackForm = ({ onSend, onLater }: FeedbackFormProps) => {
  const { t } = useI18n()
  const commentId = useId()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [neverShow, setNeverShow] = useState(false)

  const send = useCallback(
    () => onSend({ ...(rating > 0 ? { rating } : {}), comment }),
    [onSend, rating, comment],
  )
  const changeComment = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setComment(event.target.value),
    [],
  )
  const starLabel = useCallback((count: number) => t('feedback.rating.star', { count }), [t])
  const later = useCallback(() => onLater(neverShow), [onLater, neverShow])
  const canSend = rating > 0 || comment.trim().length > 0

  return (
    <div className={STACK}>
      <p className={TEXT_BODY}>{t('feedback.question')}</p>
      <StarRating
        value={rating}
        onChange={setRating}
        label={t('feedback.rating.label')}
        starLabel={starLabel}
        max={FEEDBACK_MAX_RATING}
      />
      <FormField id={commentId} label={t('feedback.comment.label')}>
        <Textarea
          id={commentId}
          rows={5}
          maxLength={FEEDBACK_COMMENT_MAX_LENGTH}
          className={FEEDBACK_COMMENT}
          value={comment}
          placeholder={t('feedback.comment.placeholder')}
          onChange={changeComment}
        />
      </FormField>
      <p className={TEXT_MUTED}>{t('feedback.privacy')}</p>
      <label className={cn(...CHECKBOX_ROW)}>
        <Checkbox checked={neverShow} label={t('feedback.never')} onChange={setNeverShow} />
        {t('feedback.never')}
      </label>
      <div className={ROW_BETWEEN_WRAP}>
        <Button variant={ButtonVariant.Outline} onClick={later}>
          {t('feedback.later')}
        </Button>
        <Button disabled={!canSend} onClick={send}>
          {t('feedback.submit')}
        </Button>
      </div>
    </div>
  )
}
