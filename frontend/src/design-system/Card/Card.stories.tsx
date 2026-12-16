import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Card, CardPadding, CardVariant } from './Card'

const meta = {
  title: 'UI/Card',
  component: Card,
  args: { title: 'Card title', children: 'Card content' },
  argTypes: {
    variant: { control: 'select', options: Object.values(CardVariant) },
    padding: { control: 'select', options: Object.values(CardPadding) },
  },
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Muted: Story = { args: { variant: CardVariant.Muted } }
export const Outline: Story = { args: { variant: CardVariant.Outline, padding: CardPadding.Lg } }

export const ScrollingBody: Story = { args: { scrollBody: true } }

export const WithCount: Story = { args: { count: 12 } }
