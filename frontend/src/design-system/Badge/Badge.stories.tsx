import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Badge, BadgeVariant } from './Badge'

const meta = {
  title: 'UI/Badge',
  component: Badge,
  args: { children: 'Badge' },
  argTypes: { variant: { control: 'select', options: Object.values(BadgeVariant) } },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Neutral: Story = {}
export const Success: Story = { args: { variant: BadgeVariant.Success } }
export const Warning: Story = { args: { variant: BadgeVariant.Warning } }
export const Danger: Story = { args: { variant: BadgeVariant.Danger } }
export const Info: Story = { args: { variant: BadgeVariant.Info } }
