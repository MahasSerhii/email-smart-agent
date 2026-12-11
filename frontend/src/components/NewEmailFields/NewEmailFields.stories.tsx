import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { NewEmailFields } from './NewEmailFields'

const meta = {
  title: 'Email/NewEmailFields',
  component: NewEmailFields,
  args: {
    value: { from: 'ann@example.com', subject: 'Where is my order?', body: 'Order ORD-1001' },
    onChange: () => undefined,
  },
} satisfies Meta<typeof NewEmailFields>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const Empty: Story = { args: { value: { from: '', subject: '', body: '' } } }
