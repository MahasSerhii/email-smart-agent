import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { AttachmentPicker } from './AttachmentPicker'
import { FileChips } from './FileChips'

const meta = {
  title: 'Email/AttachmentPicker',
  component: AttachmentPicker,
  args: { existingCount: 0, onPick: () => undefined },
} satisfies Meta<typeof AttachmentPicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Loading: Story = { args: { loading: true } }
export const Chips: Story = {
  render: () => (
    <FileChips
      files={[new File(['x'], 'invoice.pdf'), new File(['x'], 'photo.png')]}
      onRemove={() => undefined}
    />
  ),
}
