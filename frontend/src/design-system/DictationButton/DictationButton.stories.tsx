import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { DictationButton } from './DictationButton'

const LABELS = {
  start: 'Start dictation',
  stop: 'Stop dictation',
  listening: 'Listening...',
  unsupported: 'Dictation is not available in this browser.',
  denied: 'Microphone access was denied.',
  failed: 'Dictation failed.',
  privacy: 'Audio may be processed by your browser vendor.',
}

const meta = {
  title: 'UI/DictationButton',
  component: DictationButton,
  args: { language: 'en-US', labels: LABELS, onTranscript: () => undefined },
} satisfies Meta<typeof DictationButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
