import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ConnectedAccount } from './ConnectedAccount'

const connection = {
  provider: 'gmail',
  host: 'imap.gmail.com',
  port: 993,
  username: 'me@gmail.com',
  folder: 'INBOX',
  draftsFolder: '[Gmail]/Drafts',
  lastSyncedAt: null,
  lastError: null,
} as const

const mailbox = {
  id: 'mailbox-1',
  name: 'Support',
  defaultToneId: null,
  defaultInstructionId: null,
  enabled: true,
  connection,
} as const

const meta = { title: 'Mail/ConnectedAccount', component: ConnectedAccount } satisfies Meta<
  typeof ConnectedAccount
>

export default meta
type Story = StoryObj<typeof meta>

export const Connected: Story = { args: { mailboxes: [mailbox] } }
export const WithError: Story = {
  args: {
    mailboxes: [{ ...mailbox, connection: { ...connection, lastError: 'MAIL_AUTH_FAILED' } }],
  },
}
export const NotConnected: Story = { args: { mailboxes: [{ ...mailbox, connection: null }] } }
