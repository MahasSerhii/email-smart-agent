'use client'

import { useCallback, useRef, useState, type ChangeEvent } from 'react'

import { Button, ButtonVariant, PaperclipIcon, Show } from '@design-system'
import { FILE_INPUT_HIDDEN } from '@design-system/styles/app.styles'
import { TEXT_ERROR } from '@design-system/styles/text.styles'

import { ATTACHMENT_ACCEPT } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MessageKey } from '@locales'
import { checkAttachments } from '@utils/attachment-files'

export type AttachmentPickerProps = {
  existingCount: number
  loading?: boolean
  disabled?: boolean
  onPick: (files: File[]) => void | Promise<void>
}

export const AttachmentPicker = ({
  existingCount,
  loading,
  disabled,
  onPick,
}: AttachmentPickerProps) => {
  const { t } = useI18n()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<MessageKey | null>(null)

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
      <Button variant={ButtonVariant.Outline} loading={loading} disabled={disabled} onClick={open}>
        <PaperclipIcon className="size-4" />
        {t('attachments.add')}
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        accept={ATTACHMENT_ACCEPT}
        aria-label={t('attachments.add')}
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
