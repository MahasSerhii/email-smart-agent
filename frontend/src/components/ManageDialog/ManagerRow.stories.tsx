import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ManagerRow } from './ManagerRow'

const meta = {
  title: 'Settings/ManagerRow',
  component: ManagerRow,
  args: {
    id: 'tone-1',
    title: 'Friendly',
    subtitle: 'warm and helpful',
    onEdit: () => undefined,
    onToggle: () => undefined,
    onDelete: () => Promise.resolve(),
  },
  decorators: [
    (Story) => (
      <ul>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof ManagerRow>

export default meta
type Story = StoryObj<typeof meta>

export const Visible: Story = {}
export const Hidden: Story = { args: { enabled: false } }
