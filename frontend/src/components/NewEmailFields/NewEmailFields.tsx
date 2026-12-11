'use client'

import { useCallback, type ChangeEvent } from 'react'

import { FormField, Input, STACK, Textarea } from '@design-system'

import { NEW_EMAIL_BODY_ROWS } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailParts } from '@utils/raw-email'

export type NewEmailFieldsProps = {
  value: EmailParts
  disabled?: boolean
  bodyError?: string
  onChange: (value: EmailParts) => void
}

export const NewEmailFields = ({ value, disabled, bodyError, onChange }: NewEmailFieldsProps) => {
  const { t } = useI18n()
  const change = useCallback(
    (field: keyof EmailParts) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange({ ...value, [field]: event.target.value }),
    [onChange, value],
  )
  return (
    <div className={STACK}>
      <FormField id="new-from" label={t('newEmail.from')}>
        <Input
          id="new-from"
          value={value.from}
          disabled={disabled}
          placeholder={t('newEmail.fromPlaceholder')}
          onChange={change('from')}
        />
      </FormField>
      <FormField id="new-subject" label={t('newEmail.subject')}>
        <Input
          id="new-subject"
          value={value.subject}
          disabled={disabled}
          onChange={change('subject')}
        />
      </FormField>
      <FormField id="new-body" label={t('newEmail.body')} error={bodyError}>
        <Textarea
          id="new-body"
          rows={NEW_EMAIL_BODY_ROWS}
          value={value.body}
          disabled={disabled}
          invalid={Boolean(bodyError)}
          onChange={change('body')}
        />
      </FormField>
    </div>
  )
}
