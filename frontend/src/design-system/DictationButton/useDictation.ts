'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { MAX_AUDIO_SECONDS } from '@constants/api.constants'
import { MILLISECONDS_PER_SECOND } from '@constants/time.constants'
import { endListening, isRecording, openRecognition, openRecorder } from './dictation.engines'
import {
  DictationEngine,
  DictationState,
  getSpeechRecognitionCtor,
  type SpeechRecognitionLike,
  type TranscribeFn,
} from './speech.types'

export type UseDictationOptions = {
  language: string
  onTranscript: (text: string) => void
  transcribe?: TranscribeFn
  maxSeconds?: number
}

const detectEngine = (hasFallback: boolean): DictationEngine => {
  if (getSpeechRecognitionCtor()) return DictationEngine.Browser
  const canRecord = typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices)
  return canRecord && hasFallback ? DictationEngine.Recorder : DictationEngine.Unsupported
}

export const useDictation = ({
  language,
  onTranscript,
  transcribe,
  maxSeconds = MAX_AUDIO_SECONDS,
}: UseDictationOptions) => {
  const [engine, setEngine] = useState<DictationEngine | null>(null)
  const [state, setState] = useState<DictationState>(DictationState.Idle)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasFallback = Boolean(transcribe)

  useEffect(() => {
    setEngine(detectEngine(hasFallback))
  }, [hasFallback])

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  const startRecorder = useCallback(async () => {
    if (!transcribe) return
    recorderRef.current = await openRecorder({
      language,
      onTranscript,
      setState,
      transcribe,
      maxMs: maxSeconds * MILLISECONDS_PER_SECOND,
      onTimer: (timer) => {
        timerRef.current = timer
      },
      clearTimer,
    })
  }, [clearTimer, language, maxSeconds, onTranscript, transcribe])

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
    if (isRecording(recorderRef.current)) recorderRef.current?.stop()
    clearTimer()
    setState(endListening)
  }, [clearTimer])

  const start = useCallback(async () => {
    if (engine === DictationEngine.Browser) {
      recognitionRef.current = openRecognition({ language, onTranscript, setState })
    }
    if (engine === DictationEngine.Recorder) await startRecorder()
  }, [engine, language, onTranscript, startRecorder])

  useEffect(
    () => () => {
      recognitionRef.current?.abort()
      if (isRecording(recorderRef.current)) recorderRef.current?.stop()
      clearTimer()
    },
    [clearTimer],
  )

  const isListening = state === DictationState.Listening
  return useMemo(
    () => ({ engine, state, isListening, start, stop }),
    [engine, state, isListening, start, stop],
  )
}
