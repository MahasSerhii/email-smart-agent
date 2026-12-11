import { act, fireEvent, render, screen } from '@testing-library/react'

import { DictationButton } from '@design-system/DictationButton/DictationButton'
import type {
  SpeechRecognitionEventLike,
  SpeechRecognitionLike,
} from '@design-system/DictationButton/speech.types'

const LABELS = {
  start: 'Start dictation',
  stop: 'Stop dictation',
  listening: 'Listening...',
  unsupported: 'Dictation unavailable',
  denied: 'Denied',
  failed: 'Failed',
  privacy: 'Privacy',
}

class FakeRecognition implements SpeechRecognitionLike {
  static instance: FakeRecognition | null = null
  lang = ''
  interimResults = false
  continuous = false
  onresult: ((event: SpeechRecognitionEventLike) => void) | null = null
  onerror: ((event: { error: string }) => void) | null = null
  onend: (() => void) | null = null
  constructor() {
    FakeRecognition.instance = this
  }
  start = vi.fn()
  stop = vi.fn(() => this.onend?.())
  abort = vi.fn()
}

type SpeechWindow = Window & { webkitSpeechRecognition?: typeof FakeRecognition }

afterEach(() => {
  delete (window as SpeechWindow).webkitSpeechRecognition
  FakeRecognition.instance = null
})

describe('DictationButton', () => {
  it('shows a clear message where no speech API exists', async () => {
    render(<DictationButton language="en-US" labels={LABELS} onTranscript={vi.fn()} />)
    expect(await screen.findByText('Dictation unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('inserts recognised text through onTranscript and never auto-sends', async () => {
    ;(window as SpeechWindow).webkitSpeechRecognition = FakeRecognition
    const onTranscript = vi.fn()
    render(<DictationButton language="en-US" labels={LABELS} onTranscript={onTranscript} />)

    const button = await screen.findByRole('button', { name: LABELS.start })
    fireEvent.click(button)
    expect(FakeRecognition.instance?.start).toHaveBeenCalled()
    expect(await screen.findByRole('status')).toHaveTextContent(LABELS.listening)

    act(() =>
      FakeRecognition.instance?.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: ' hello world ' } }],
      }),
    )
    expect(onTranscript).toHaveBeenCalledWith('hello world')

    fireEvent.click(screen.getByRole('button', { name: LABELS.stop }))
    expect(FakeRecognition.instance?.stop).toHaveBeenCalled()
  })

  it('reports a denied microphone', async () => {
    ;(window as SpeechWindow).webkitSpeechRecognition = FakeRecognition
    render(<DictationButton language="en-US" labels={LABELS} onTranscript={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: LABELS.start }))
    act(() => FakeRecognition.instance?.onerror?.({ error: 'not-allowed' }))
    expect(await screen.findByText(LABELS.denied)).toBeInTheDocument()
  })
})
