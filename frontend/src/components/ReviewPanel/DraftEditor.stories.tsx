import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { DRAFT } from '../../tests/helpers/fixtures'
import { DraftEditor } from './DraftEditor'

const meta = {
  title: 'Email/DraftEditor',
  component: DraftEditor,
  args: {
    draft: DRAFT,
    maxLength: 8000,
    onApprove: async () => undefined,
    onSave: async () => undefined,
    onReject: async () => undefined,
    onRegenerate: async () => undefined,
    isRegenerating: false,
  },
} satisfies Meta<typeof DraftEditor>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const LongDraft: Story = {
  args: { draft: { ...DRAFT, body: `${DRAFT.body}\n\n`.repeat(12) } },
}
