'use client'

import { useCallback, useRef, useState, type ChangeEvent } from 'react'

import { Button, ButtonSize, ButtonVariant, PaperclipIcon, PlusIcon, Show } from '@design-system'
import { FILE_INPUT_HIDDEN } from '@design-system/styles/app.styles'
import { TEXT_ERROR } from '@design-system/styles/text.styles'

import { ATTACHMENT_ACCEPT } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MessageKey } from '@locales'
import { checkAttachments } from '@utils/attachment-files'

export enum AttachmentPickerStyle {
  Icon = 'icon',
  Add = 'add',
  Choose = 'choose',
}

export type AttachmentPickerProps = {
  pickerStyle?: AttachmentPickerStyle
  existingCount: number
  loading?: boolean
  disabled?: boolean
  onPick: (files: File[]) => void | Promise<void>
}

export const AttachmentPicker = ({
  pickerStyle = AttachmentPickerStyle.Icon,
  existingCount,
  loading,
  disabled,
  onPick,
}: AttachmentPickerProps) => {
  const { t } = useI18n()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<MessageKey | null>(null)

  const isAdd = pickerStyle === AttachmentPickerStyle.Add
  const isChoose = pickerStyle === AttachmentPickerStyle.Choose
  const isLabelled = isAdd || isChoose
  const open = useCallback(() => input.current?.click(), [])
  const change = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? [])
      event.target.value = ''
      if (files.length === 0) return
      const check = checkAttachments(files, existingCount)
      setError(check.error)
      if (!check.error) await onPick(check.accepted)
    },
    [existingCount, onPick],
  )

  return (
    <>
      <Button
        variant={isLabelled ? ButtonVariant.Outline : ButtonVariant.Ghost}
        size={isLabelled ? undefined : ButtonSize.IconRound}
        loading={loading}
        disabled={disabled}
        aria-label={isLabelled ? undefined : t('attachments.add')}
        title={isLabelled ? undefined : t('attachments.add')}
        onClick={open}
      >
        <Show when={isLabelled} fallback={<PaperclipIcon className="size-4" />}>
          <Show when={!loading}>
            {isChoose ? <PaperclipIcon className="size-4" /> : <PlusIcon className="size-4" />}
          </Show>
          {t(isChoose ? 'sources.upload.choose' : 'manage.add')}
        </Show>
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        accept={ATTACHMENT_ACCEPT}
        aria-label={t('attachments.choose')}
        className={FILE_INPUT_HIDDEN}
        onChange={change}
      />
      <Show when={error}>
        {(key) => (
          <p role="alert" className={`${TEXT_ERROR} basis-full`}>
            {t(key)}
          </p>
        )}
      </Show>
    </>
  )
}
