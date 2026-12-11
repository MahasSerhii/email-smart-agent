import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { EmailView } from '@constants/api.enums'
import { DEFAULT_EMAIL_QUERY } from '@requests/emails.requests'

import { OVERVIEW } from '../../tests/helpers/fixtures'
import { InboxToolbar } from './InboxToolbar'

const meta = {
  title: 'Email/InboxToolbar',
  component: InboxToolbar,
  args: {
    query: DEFAULT_EMAIL_QUERY,
    overview: OVERVIEW,
    emptyingTrash: false,
    onChange: () => undefined,
    onEmptyTrash: async () => undefined,
  },
} satisfies Meta<typeof InboxToolbar>

export default meta
type Story = StoryObj<typeof meta>

export const Inbox: Story = {}
export const Trash: Story = { args: { query: { ...DEFAULT_EMAIL_QUERY, view: EmailView.Trash } } }
