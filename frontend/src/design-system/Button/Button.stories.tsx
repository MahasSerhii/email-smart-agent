import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Button } from './Button'
import { ButtonSize, ButtonVariant } from './Button.types'

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Button' },
  argTypes: {
    variant: { control: 'select', options: Object.values(ButtonVariant) },
    size: { control: 'select', options: Object.values(ButtonSize) },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = { args: { variant: ButtonVariant.Primary } }
export const Secondary: Story = { args: { variant: ButtonVariant.Secondary } }
export const Outline: Story = { args: { variant: ButtonVariant.Outline } }
export const Ghost: Story = { args: { variant: ButtonVariant.Ghost } }
export const Link: Story = { args: { variant: ButtonVariant.Link, size: ButtonSize.Inline } }
export const Danger: Story = { args: { variant: ButtonVariant.Danger } }
export const Loading: Story = { args: { loading: true } }
export const FullWidth: Story = { args: { fullWidth: true } }

export const BlocksWhileAsyncCallIsRunning: Story = {
  args: { onClick: () => new Promise<void>((resolve) => setTimeout(resolve, 2000)) },
}
