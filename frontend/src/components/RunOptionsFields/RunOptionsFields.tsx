'use client'

import { useCallback, useMemo, type ChangeEvent } from 'react'

import { DictationButton, FormField, Select, Textarea } from '@design-system'
import { INSTRUCTION_FIELD_STYLE } from '@design-system/styles/email.styles'
import { ROW_BETWEEN } from '@design-system/styles/layout.styles'

import { NO_VALUE } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { TemplateView } from '@generated/openapi'
import { useDictationProps } from '@hooks/useDictationProps'
import { appendDictation } from '@utils/draft-text'
import { hasTooManyUrls } from '@utils/url-lines'

export type RunOptionsFieldsProps = {
  idPrefix: string
  tones: TemplateView[]
  instructions: TemplateView[]
  toneId: string
  instruction: string
  referenceUrls: string
  maxLength: number
  disabled?: boolean
  onToneChange: (toneId: string) => void
  onInstructionChange: (text: string) => void
  onReferenceUrlsChange: (text: string) => void
}

export const RunOptionsFields = ({
  idPrefix,
  tones,
  instructions,
  toneId,
  instruction,
  referenceUrls,
  maxLength,
  disabled,
  onToneChange,
  onInstructionChange,
  onReferenceUrlsChange,
}: RunOptionsFieldsProps) => {
  const { t } = useI18n()
  const dictation = useDictationProps()
  const toneFieldId = `${idPrefix}-tone`
  const templateFieldId = `${idPrefix}-template`
  const instructionId = `${idPrefix}-instruction`
  const urlsId = `${idPrefix}-urls`
  const isTooMany = hasTooManyUrls(referenceUrls)
  const defaultTone = useMemo(() => tones.find((tone) => tone.isDefault), [tones])

  const changeTone = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => onToneChange(event.target.value),
    [onToneChange],
  )
  const pickTemplate = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const template = instructions.find((item) => item.id === event.target.value)
      if (template) onInstructionChange(template.content)
    },
    [instructions, onInstructionChange],
  )
  const changeInstruction = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => onInstructionChange(event.target.value),
    [onInstructionChange],
  )
  const changeUrls = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => onReferenceUrlsChange(event.target.value),
    [onReferenceUrlsChange],
  )
  const addDictation = useCallback(
    (text: string) => onInstructionChange(appendDictation(instruction, text)),
    [instruction, onInstructionChange],
  )

  return (
    <>
      <FormField id={toneFieldId} label={t('options.tone')}>
        <Select id={toneFieldId} value={toneId} disabled={disabled} onChange={changeTone}>
          <option value={NO_VALUE}>
            {defaultTone
              ? t('options.toneDefault', { name: defaultTone.name })
              : t('options.toneAuto')}
          </option>
          {tones.map((tone) => (
            <option key={tone.id} value={tone.id}>
              {tone.name}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField
        id={instructionId}
        label={t('options.instruction')}
        hint={t('options.instructionHint')}
      >
        <Select
          id={templateFieldId}
          aria-label={t('options.template')}
          value={NO_VALUE}
          disabled={disabled || instructions.length === 0}
          onChange={pickTemplate}
        >
          <option value={NO_VALUE}>{t('options.template')}</option>
          {instructions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
        <div className={ROW_BETWEEN}>
          <Textarea
            id={instructionId}
            className={INSTRUCTION_FIELD_STYLE}
            value={instruction}
            maxLength={maxLength}
            disabled={disabled}
            placeholder={t('options.instructionPlaceholder')}
            onChange={changeInstruction}
          />
          <DictationButton
            language={dictation.language}
            labels={dictation.labels}
            transcribe={dictation.transcribe}
            disabled={disabled}
            onTranscript={addDictation}
          />
        </div>
      </FormField>
      <FormField
        id={urlsId}
        label={t('options.urls')}
        hint={t('options.urlsHint')}
        error={isTooMany ? t('options.urlsTooMany') : undefined}
      >
        <Textarea
          id={urlsId}
          className={INSTRUCTION_FIELD_STYLE}
          value={referenceUrls}
          disabled={disabled}
          placeholder={t('options.urlsPlaceholder')}
          onChange={changeUrls}
        />
      </FormField>
    </>
  )
}
