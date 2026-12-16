import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { DEFAULT_EMAIL_QUERY } from '@requests/emails.requests'

import { LABELS, OVERVIEW } from '../../tests/helpers/fixtures'
import { MailSidebar } from './MailSidebar'

const meta = {
  title: 'Email/MailSidebar',
  component: MailSidebar,
  args: {
    query: DEFAULT_EMAIL_QUERY,
    overview: OVERVIEW,
    labels: LABELS,
    isOutboxOpen: false,
    onOpenOutbox: () => undefined,
    onChange: () => undefined,
    onCompose: () => undefined,
  },
} satisfies Meta<typeof MailSidebar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const MailboxSelected: Story = {
  args: { query: { ...DEFAULT_EMAIL_QUERY, labelId: 'label-1' } },
}
