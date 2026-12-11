'use client'

import { useCallback, useMemo, useRef, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  FormField,
  Select,
  SendIcon,
  Show,
  STACK,
  Textarea,
  UploadIcon,
} from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import { FILE_INPUT_HIDDEN } from '@design-system/styles/app.styles'

import { AttachmentPicker } from '@components/AttachmentPicker/AttachmentPicker'
import { FileChips } from '@components/AttachmentPicker/FileChips'
import { NewEmailFields } from '@components/NewEmailFields/NewEmailFields'
import { RunOptionsFields } from '@components/RunOptionsFields/RunOptionsFields'
import {
  COMPOSER_ROWS,
  DEFAULT_INSTRUCTION_MAX,
  EML_ACCEPT,
  NO_VALUE,
} from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MailboxView, MetaResponse, TemplateView } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'
import { useRunOptions } from '@hooks/useRunOptions'
import { isEmlFile } from '@utils/eml-file'
import { hasTooManyUrls } from '@utils/url-lines'
import { toNullable } from '@utils/draft-text'
import { buildRawEmail, isEmailPartsComplete, type EmailParts } from '@utils/raw-email'

export type EmailComposerProps = {
  meta: MetaResponse | null
  actions: ReturnType<typeof useInboxActions>
  mailboxes: MailboxView[]
  tones: TemplateView[]
  instructions: TemplateView[]
}

const EMPTY_PARTS: EmailParts = { from: '', subject: '', body: '' }

export const EmailComposer = ({
  meta,
  actions,
  mailboxes,
  tones,
  instructions,
}: EmailComposerProps) => {
  const { t } = useI18n()
  const [isStructured, setIsStructured] = useState(true)
  const [raw, setRaw] = useState('')
  const [parts, setParts] = useState(EMPTY_PARTS)
  const [mailboxId, setMailboxId] = useState(NO_VALUE)
  const [fileError, setFileError] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const fileInput = useRef<HTMLInputElement>(null)
  const {
    toneId,
    instruction,
    referenceUrls,
    options,
    setToneId,
    setInstruction,
    setReferenceUrls,
    reset,
  } = useRunOptions()
  const { submit, upload, demo } = actions
  const isBusy = submit.isPending || upload.isPending || demo.isPending
  const maxChars = meta?.maxEmailChars
  const text = isStructured ? buildRawEmail(parts) : raw
  const isTooLong = maxChars !== undefined && text.length > maxChars
  const lengthError = isTooLong ? t('validation.tooLong') : undefined
  const fieldError = lengthError ?? (fileError ? t('validation.emlOnly') : undefined)
  const isReady = isStructured ? isEmailPartsComplete(parts) : raw.trim() !== ''
  const runOptions = useMemo(
    () => ({ ...options, mailboxId: toNullable(mailboxId) }),
    [options, mailboxId],
  )

  const clear = useCallback(() => {
    setRaw('')
    setParts(EMPTY_PARTS)
    setFiles([])
    reset()
  }, [reset])
  const changeRaw = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => {
    setRaw(event.target.value)
  }, [])
  const changeMailbox = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => setMailboxId(event.target.value),
    [],
  )
  const toggleMode = useCallback(() => setIsStructured((current) => !current), [])
  const send = useCallback(
    () => submit.run({ raw: text, files, ...runOptions }, clear),
    [submit, text, files, runOptions, clear],
  )
  const addFiles = useCallback(
    (picked: File[]) => setFiles((current) => [...current, ...picked]),
    [],
  )
  const removeFile = useCallback(
    (index: number) => setFiles((current) => current.filter((_, position) => position !== index)),
    [],
  )
  const openFilePicker = useCallback(() => fileInput.current?.click(), [])
  const loadDemo = useCallback(() => demo.run(), [demo])
  const pickFile = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      const isValid = isEmlFile(file)
      setFileError(!isValid)
      if (isValid) await upload.run(file, runOptions)
    },
    [upload, runOptions],
  )

  return (
    <div className={STACK}>
      <Show when={mailboxes.length > 0}>
        <FormField id="composer-mailbox" label={t('composer.mailbox')}>
          <Select
            id="composer-mailbox"
            value={mailboxId}
            disabled={isBusy}
            onChange={changeMailbox}
          >
            <option value={NO_VALUE}>{t('composer.noMailbox')}</option>
            {mailboxes.map((mailbox) => (
              <option key={mailbox.id} value={mailbox.id}>
                {mailbox.name}
              </option>
            ))}
          </Select>
        </FormField>
      </Show>
      <Show
        when={isStructured}
        fallback={
          <FormField id="email-raw" label={t('composer.label')} error={fieldError}>
            <Textarea
              id="email-raw"
              rows={COMPOSER_ROWS}
              value={raw}
              invalid={isTooLong}
              disabled={isBusy}
              placeholder={t('composer.placeholder')}
              onChange={changeRaw}
            />
          </FormField>
        }
      >
        <NewEmailFields
          value={parts}
          disabled={isBusy}
          bodyError={fieldError}
          onChange={setParts}
        />
      </Show>
      <Show when={files.length > 0}>
        <FileChips files={files} disabled={isBusy} onRemove={removeFile} />
      </Show>
      <RunOptionsFields
        idPrefix="composer"
        tones={tones}
        instructions={instructions}
        toneId={toneId}
        instruction={instruction}
        referenceUrls={referenceUrls}
        maxLength={meta?.instructionMaxLength ?? DEFAULT_INSTRUCTION_MAX}
        disabled={isBusy}
        onToneChange={setToneId}
        onInstructionChange={setInstruction}
        onReferenceUrlsChange={setReferenceUrls}
      />
      <div className={ACTION_ROW}>
        <Button
          disabled={!isReady || isTooLong || hasTooManyUrls(referenceUrls)}
          loading={submit.isPending}
          onClick={send}
        >
          <SendIcon className="size-4" />
          {t('composer.submit')}
        </Button>
        <Button variant={ButtonVariant.Outline} disabled={isBusy} onClick={openFilePicker}>
          <UploadIcon className="size-4" />
          {t('composer.upload')}
        </Button>
        <AttachmentPicker existingCount={files.length} disabled={isBusy} onPick={addFiles} />
        <Button variant={ButtonVariant.Outline} disabled={isBusy} onClick={toggleMode}>
          {isStructured ? t('composer.pasteRaw') : t('composer.useForm')}
        </Button>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.Md}
          loading={demo.isPending}
          disabled={isBusy}
          onClick={loadDemo}
        >
          {t('composer.demo', { count: meta?.demoEmailCount ?? 0 })}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept={EML_ACCEPT}
          aria-label={t('composer.upload')}
          className={FILE_INPUT_HIDDEN}
          onChange={pickFile}
        />
      </div>
    </div>
  )
}
