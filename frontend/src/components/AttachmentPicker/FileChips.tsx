'use client'

import { useCallback } from 'react'

import { Button, ButtonSize, ButtonVariant, CloseIcon } from '@design-system'
import { FILE_CHIP } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { useI18n } from '@contexts/I18nContext'
import { formatFileSize } from '@utils/attachment-files'

export type FileChipsProps = {
  files: File[]
  disabled?: boolean
  onRemove: (index: number) => void
}

export const FileChips = ({ files, disabled, onRemove }: FileChipsProps) => {
  const { t } = useI18n()
  const remove = useCallback((index: number) => () => onRemove(index), [onRemove])
  return (
    <ul className="flex flex-col gap-1">
      {files.map((file, index) => (
        <li key={`${file.name}-${index}`} className={FILE_CHIP}>
          <span className="truncate">
            {file.name} <span className={TEXT_MUTED}>{formatFileSize(file.size)}</span>
          </span>
          <Button
            variant={ButtonVariant.Ghost}
            size={ButtonSize.IconRound}
            disabled={disabled}
            aria-label={t('attachments.remove', { name: file.name })}
            onClick={remove(index)}
          >
            <CloseIcon className="size-4" />
          </Button>
        </li>
      ))}
    </ul>
  )
}
