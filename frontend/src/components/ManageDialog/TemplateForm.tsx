'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import { Button, ButtonVariant, FormField, Input, Textarea } from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import { MANAGER_FORM } from '@design-system/styles/manage.styles'

import { MANAGER_TEXT_ROWS } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { TemplateView } from '@generated/openapi'

export type TemplateFormValues = { name: string; content: string }

export type TemplateFormProps = {
  idPrefix: string
  initial?: TemplateView
  nameMax: number
  contentMax: number
  busy: boolean
  onSubmit: (values: TemplateFormValues) => Promise<void>
  onCancel: () => void
}

export const TemplateForm = ({
  idPrefix,
  initial,
  nameMax,
  contentMax,
  busy,
  onSubmit,
  onCancel,
}: TemplateFormProps) => {
  const { t } = useI18n()
  const [name, setName] = useState(initial?.name ?? '')
  const [content, setContent] = useState(initial?.content ?? '')
  const changeName = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value),
    [],
  )
  const changeContent = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setContent(event.target.value),
    [],
  )
  const submit = useCallback(() => onSubmit({ name, content }), [onSubmit, name, content])
  const isValid = name.trim() !== '' && content.trim() !== ''
  return (
    <div className={MANAGER_FORM}>
      <FormField id={`${idPrefix}-name`} label={t('manage.name')}>
        <Input id={`${idPrefix}-name`} value={name} maxLength={nameMax} onChange={changeName} />
      </FormField>
      <FormField id={`${idPrefix}-content`} label={t('manage.content')}>
        <Textarea
          id={`${idPrefix}-content`}
          rows={MANAGER_TEXT_ROWS}
          value={content}
          maxLength={contentMax}
          onChange={changeContent}
        />
      </FormField>
      <div className={ACTION_ROW}>
        <Button disabled={!isValid} loading={busy} onClick={submit}>
          {t('manage.save')}
        </Button>
        <Button variant={ButtonVariant.Ghost} disabled={busy} onClick={onCancel}>
          {t('manage.cancel')}
        </Button>
      </div>
    </div>
  )
}
