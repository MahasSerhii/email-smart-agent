import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Alert, AlertVariant } from './Alert'

const meta = {
  title: 'UI/Alert',
  component: Alert,
  args: { children: 'Something happened' },
  argTypes: { variant: { control: 'select', options: Object.values(AlertVariant) } },
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Info: Story = {}
export const Success: Story = { args: { variant: AlertVariant.Success } }
export const Danger: Story = { args: { variant: AlertVariant.Danger } }
