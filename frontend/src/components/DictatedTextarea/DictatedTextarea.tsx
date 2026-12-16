'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import {
  ButtonSize,
  ButtonVariant,
  DictationButton,
  Show,
  TEXT_ERROR,
  TEXT_MUTED,
  Textarea,
  cn,
  type DictationStatusText,
  type TextareaProps,
} from '@design-system'
import {
  DICTATED_FIELD,
  DICTATED_MIC,
  DICTATED_WRAPPER,
} from '@design-system/styles/dictation.styles'

import { useDictationProps } from '@hooks/useDictationProps'
import { appendDictation } from '@utils/draft-text'

export type DictatedTextareaProps = Omit<TextareaProps, 'value' | 'onChange'> & {
  value: string
  onValueChange: (value: string) => void
}

export const DictatedTextarea = ({
  value,
  onValueChange,
  className,
  disabled,
  ...rest
}: DictatedTextareaProps) => {
  const dictation = useDictationProps()
  const [status, setStatus] = useState<DictationStatusText | null>(null)
  const change = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => onValueChange(event.target.value),
    [onValueChange],
  )
  const addDictation = useCallback(
    (text: string) => onValueChange(appendDictation(value, text)),
    [onValueChange, value],
  )

  return (
    <div className="flex w-full flex-col gap-1">
      <div className={DICTATED_WRAPPER}>
        <Textarea
          {...rest}
          value={value}
          disabled={disabled}
          className={cn(DICTATED_FIELD, className)}
          onChange={change}
        />
        <div className={DICTATED_MIC}>
          <DictationButton
            language={dictation.language}
            labels={dictation.labels}
            transcribe={dictation.transcribe}
            disabled={disabled}
            size={ButtonSize.IconRound}
            idleVariant={ButtonVariant.Ghost}
            onStatus={setStatus}
            onTranscript={addDictation}
          />
        </div>
      </div>
      <Show when={status}>
        {(current) => (
          <span role="status" className={current.isError ? TEXT_ERROR : TEXT_MUTED}>
            {current.text}
          </span>
        )}
      </Show>
    </div>
  )
}
