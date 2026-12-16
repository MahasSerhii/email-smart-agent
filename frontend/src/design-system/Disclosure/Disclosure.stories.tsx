import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Disclosure } from './Disclosure'

const meta = {
  title: 'UI/Disclosure',
  component: Disclosure,
  args: { title: 'What the agent checked', children: 'Steps appear here' },
} satisfies Meta<typeof Disclosure>

export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
export const Open: Story = { args: { defaultOpen: true } }
