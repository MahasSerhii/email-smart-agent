import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { LabelColor } from '@constants/api.enums'

import { LabelBadge } from './LabelBadge'

const meta = {
  title: 'Email/LabelBadge',
  component: LabelBadge,
  args: {
    label: {
      id: 'label-1',
      name: 'VIP',
      color: LabelColor.Violet,
      showInSidebar: true,
      showInList: true,
    },
  },
} satisfies Meta<typeof LabelBadge>

export default meta
type Story = StoryObj<typeof meta>

export const Static: Story = {}
export const Clickable: Story = { args: { onClick: () => undefined } }
export const Selected: Story = { args: { onClick: () => undefined, selected: true } }
