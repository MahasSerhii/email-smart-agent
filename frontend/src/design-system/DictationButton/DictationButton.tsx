'use client'

import { Button } from '../Button/Button'
import { ButtonSize, ButtonVariant } from '../Button/Button.types'
import { MicIcon, StopIcon } from '../Icons/Icons'
import { Hide, Show } from '../Show/Show'
import { ROW, TEXT_ERROR, TEXT_MUTED } from '../styles'
import { DictationState, type DictationLabels, type TranscribeFn } from './speech.types'
import { useDictation } from './useDictation'
import { useDictationStatus, type DictationStatusText } from './useDictationStatus'

export type { DictationStatusText }

export type DictationButtonProps = {
  language: string
  labels: DictationLabels
  onTranscript: (text: string) => void
  transcribe?: TranscribeFn
  disabled?: boolean
  size?: ButtonSize
  idleVariant?: ButtonVariant
  onStatus?: (status: DictationStatusText | null) => void
}

export const DictationButton = ({
  language,
  labels,
  onTranscript,
  transcribe,
  disabled,
  size = ButtonSize.Icon,
  idleVariant = ButtonVariant.Outline,
  onStatus,
}: DictationButtonProps) => {
  const { engine, state, isListening, start, stop } = useDictation({
    language,
    onTranscript,
    transcribe,
  })
  const { status, isUnsupported, isError, isExternal } = useDictationStatus(
    engine,
    state,
    labels,
    onStatus,
  )

  return (
    <div className={ROW}>
      <Hide when={isUnsupported}>
        <Button
          variant={isListening ? ButtonVariant.Danger : idleVariant}
          size={size}
          disabled={disabled || engine === null}
          loading={state === DictationState.Transcribing}
          aria-pressed={isListening}
          aria-label={isListening ? labels.stop : labels.start}
          title={labels.privacy}
          onClick={isListening ? stop : start}
        >
          <Show when={isListening} fallback={<MicIcon />}>
            <StopIcon />
          </Show>
        </Button>
      </Hide>
      <Show when={isUnsupported && !isExternal}>
        <p className={TEXT_MUTED}>{labels.unsupported}</p>
      </Show>
      <Show when={isExternal ? null : status}>
        {(text) => (
          <span role="status" className={isError ? TEXT_ERROR : TEXT_MUTED}>
            {text}
          </span>
        )}
      </Show>
    </div>
  )
}
