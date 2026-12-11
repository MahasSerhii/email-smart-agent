export interface SpeechResultLike {
  isFinal: boolean
  0: { transcript: string }
}

export interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<SpeechResultLike>
}

export interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionCtor
  webkitSpeechRecognition?: SpeechRecognitionCtor
}

export const getSpeechRecognitionCtor = (): SpeechRecognitionCtor | null => {
  const speechWindow = window as SpeechWindow
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

export enum DictationEngine {
  Browser = 'browser',
  Recorder = 'recorder',
  Unsupported = 'unsupported',
}

export enum DictationState {
  Idle = 'idle',
  Listening = 'listening',
  Transcribing = 'transcribing',
  Denied = 'denied',
  Failed = 'failed',
}

export type DictationLabels = {
  start: string
  stop: string
  listening: string
  unsupported: string
  denied: string
  failed: string
  privacy: string
}

export type TranscribeFn = (audio: Blob, language: string) => Promise<string>
