import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { EmailBadges } from './EmailBadges'

const meta = { title: 'Email/EmailBadges', component: EmailBadges } satisfies Meta<
  typeof EmailBadges
>

export default meta
type Story = StoryObj<typeof meta>

const BASE = {
  category: null,
  urgency: null,
  language: null,
  injectionSuspected: false,
  runStatus: null,
  draftStatus: null,
} as const

export const Classified: Story = {
  args: {
    ...BASE,
    category: 'order_status',
    urgency: 'normal',
    language: 'en',
    runStatus: 'completed',
    draftStatus: 'pending',
  },
}
export const Escalated: Story = {
  args: { ...BASE, category: 'legal', urgency: 'high', language: 'de', runStatus: 'escalated' },
}
export const Injection: Story = {
  args: { ...BASE, category: 'other', runStatus: 'completed', injectionSuspected: true },
}
