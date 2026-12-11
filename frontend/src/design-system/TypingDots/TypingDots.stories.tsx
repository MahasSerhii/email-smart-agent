import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { TypingDots } from './TypingDots'

const meta = {
  title: 'UI/TypingDots',
  component: TypingDots,
  args: { label: 'The assistant is answering' },
} satisfies Meta<typeof TypingDots>

export default meta
export const Default: StoryObj<typeof meta> = {}
