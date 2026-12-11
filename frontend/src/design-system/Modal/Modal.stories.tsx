import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Modal } from './Modal'

const meta = {
  title: 'Overlay/Modal',
  component: Modal,
  args: { open: true, title: 'Model settings', closeLabel: 'Close', onClose: () => undefined },
} satisfies Meta<typeof Modal>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = { args: { children: <p>Dialog content goes here.</p> } }
