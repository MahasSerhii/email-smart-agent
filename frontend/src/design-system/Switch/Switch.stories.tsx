import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Switch } from './Switch'

const meta = {
  title: 'UI/Switch',
  component: Switch,
  args: { checked: false, onChange: () => undefined, children: 'Auto reply' },
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Off: Story = {}
export const On: Story = { args: { checked: true } }
export const Disabled: Story = { args: { disabled: true } }
