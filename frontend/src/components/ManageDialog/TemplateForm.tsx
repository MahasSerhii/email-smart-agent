'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonVariant,
  FormField,
  Input,
  Select,
  Show,
  Switch,
  Textarea,
} from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import { MANAGER_FORM } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { ReferenceTextarea } from '@components/ReferenceTextarea/ReferenceTextarea'
import { MANAGER_TEXT_ROWS } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { LabelView, TemplateView } from '@generated/openapi'

export type TemplateFormValues = {
  name: string
  content: string
  triggers?: string[]
  labelId?: string | null
  replyText?: string
  replyTextEnabled?: boolean
}

export type TemplateReferences = {
  sources: readonly string[]
  tones: readonly string[]
  labels: readonly LabelView[]
}

export type TemplateFormProps = {
  idPrefix: string
  initial?: TemplateView
  nameMax: number
  contentMax: number
  references?: TemplateReferences
  busy: boolean
  onSubmit: (values: TemplateFormValues) => Promise<void>
  onCancel: () => void
}

export const TemplateForm = ({
  idPrefix,
  initial,
  nameMax,
  contentMax,
  references,
  busy,
  onSubmit,
  onCancel,
}: TemplateFormProps) => {
  const { t } = useI18n()
  const [name, setName] = useState(initial?.name ?? '')
  const [content, setContent] = useState(initial?.content ?? '')
  const [triggers, setTriggers] = useState(initial?.triggers.join(', ') ?? '')
  const [labelId, setLabelId] = useState(initial?.labelId ?? '')
  const [replyText, setReplyText] = useState(initial?.replyText ?? '')
  const [replyTextEnabled, setReplyTextEnabled] = useState(initial?.replyTextEnabled ?? false)
  const changeReplyText = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setReplyText(event.target.value),
    [],
  )
  const changeLabel = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => setLabelId(event.target.value),
    [],
  )
  const changeTriggers = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setTriggers(event.target.value),
    [],
  )
  const changeName = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value),
    [],
  )
  const changeContent = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setContent(event.target.value),
    [],
  )
  const submit = useCallback(
    () =>
      onSubmit(
        references
          ? {
              name,
              content,
              triggers: splitTriggers(triggers),
              labelId: labelId || null,
              replyText,
              replyTextEnabled: replyTextEnabled && replyText.trim() !== '',
            }
          : { name, content },
      ),
    [onSubmit, name, content, triggers, labelId, replyText, replyTextEnabled, references],
  )
  const isValid = name.trim() !== '' && content.trim() !== ''
  return (
    <div className={MANAGER_FORM}>
      <FormField id={`${idPrefix}-name`} label={t('manage.name')}>
        <Input id={`${idPrefix}-name`} value={name} maxLength={nameMax} onChange={changeName} />
      </FormField>
      <FormField
        id={`${idPrefix}-content`}
        label={references ? t('manage.prompt') : t('manage.content')}
      >
        <Show
          when={references}
          fallback={
            <Textarea
              id={`${idPrefix}-content`}
              rows={MANAGER_TEXT_ROWS}
              value={content}
              maxLength={contentMax}
              onChange={changeContent}
            />
          }
        >
          {(refs) => (
            <ReferenceTextarea
              id={`${idPrefix}-content`}
              rows={MANAGER_TEXT_ROWS}
              value={content}
              maxLength={contentMax}
              sources={refs.sources}
              tones={refs.tones}
              onChange={setContent}
            />
          )}
        </Show>
      </FormField>
      <Show when={references}>
        <p className={TEXT_MUTED}>{t('references.hint')}</p>
        <FormField id={`${idPrefix}-reply-text`} label={t('manage.replyText')}>
          <Textarea
            id={`${idPrefix}-reply-text`}
            rows={MANAGER_TEXT_ROWS}
            value={replyText}
            maxLength={contentMax}
            onChange={changeReplyText}
          />
        </FormField>
        <Switch
          checked={replyTextEnabled}
          disabled={replyText.trim() === ''}
          onChange={setReplyTextEnabled}
        >
          {t('manage.replyTextEnabled')}
        </Switch>
        <p className={TEXT_MUTED}>{t('manage.replyTextHint')}</p>
        <FormField id={`${idPrefix}-triggers`} label={t('references.triggers')}>
          <Input
            id={`${idPrefix}-triggers`}
            value={triggers}
            placeholder={t('references.triggersPlaceholder')}
            onChange={changeTriggers}
          />
        </FormField>
        <p className={TEXT_MUTED}>{t('references.triggersHint')}</p>
        <FormField id={`${idPrefix}-badge`} label={t('references.badge')}>
          <Select id={`${idPrefix}-badge`} value={labelId} onChange={changeLabel}>
            <option value="">{t('references.badgeNone')}</option>
            {references?.labels.map((label) => (
              <option key={label.id} value={label.id}>
                {label.name}
              </option>
            ))}
          </Select>
        </FormField>
        <p className={TEXT_MUTED}>{t('references.badgeHint')}</p>
      </Show>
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

const splitTriggers = (raw: string): string[] =>
  raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
