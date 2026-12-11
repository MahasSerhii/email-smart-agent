import {
  DictationState,
  getSpeechRecognitionCtor,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionLike,
  type TranscribeFn,
} from './speech.types'

const PERMISSION_ERRORS = ['not-allowed', 'service-not-allowed']
const RECORDING_STATE = 'recording'

type StateSetter = (update: DictationState | ((current: DictationState) => DictationState)) => void

export interface RecognitionOptions {
  language: string
  onTranscript: (text: string) => void
  setState: StateSetter
}

export interface RecorderOptions extends RecognitionOptions {
  transcribe: TranscribeFn
  maxMs: number
  onTimer: (timer: ReturnType<typeof setTimeout>) => void
  clearTimer: () => void
}

export const endListening = (current: DictationState): DictationState =>
  current === DictationState.Listening ? DictationState.Idle : current

export const isRecording = (recorder: MediaRecorder | null): boolean =>
  recorder?.state === RECORDING_STATE

const finalTranscript = (event: SpeechRecognitionEventLike): string =>
  Array.from(event.results)
    .slice(event.resultIndex)
    .filter((part) => part.isFinal)
    .map((part) => part[0].transcript)
    .join(' ')
    .trim()

export const openRecognition = ({
  language,
  onTranscript,
  setState,
}: RecognitionOptions): SpeechRecognitionLike | null => {
  const Ctor = getSpeechRecognitionCtor()
  if (!Ctor) return null
  const recognition = new Ctor()
  recognition.lang = language
  recognition.interimResults = false
  recognition.continuous = false
  recognition.onresult = (event) => {
    const text = finalTranscript(event)
    if (text) onTranscript(text)
  }
  recognition.onerror = (event) =>
    setState(
      PERMISSION_ERRORS.includes(event.error) ? DictationState.Denied : DictationState.Failed,
    )
  recognition.onend = () => setState(endListening)
  setState(DictationState.Listening)
  recognition.start()
  return recognition
}

export const openRecorder = async (options: RecorderOptions): Promise<MediaRecorder | null> => {
  const { language, onTranscript, setState, transcribe, maxMs, onTimer, clearTimer } = options
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const recorder = new MediaRecorder(stream)
    const chunks: Blob[] = []
    recorder.ondataavailable = (event) => chunks.push(event.data)
    recorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop())
      clearTimer()
      setState(DictationState.Transcribing)
      try {
        const text = (
          await transcribe(new Blob(chunks, { type: recorder.mimeType }), language)
        ).trim()
        if (text) onTranscript(text)
        setState(DictationState.Idle)
      } catch {
        setState(DictationState.Failed)
      }
    }
    recorder.start()
    setState(DictationState.Listening)
    onTimer(setTimeout(() => recorder.stop(), maxMs))
    return recorder
  } catch {
    setState(DictationState.Denied)
    return null
  }
}
