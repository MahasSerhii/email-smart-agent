import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ButtonSize, ButtonVariant } from './Button.types'
import { ButtonLink } from './ButtonLink'

const meta = {
  title: 'UI/ButtonLink',
  component: ButtonLink,
  args: { children: 'Book a meeting', href: 'https://example.com' },
  argTypes: {
    variant: { control: 'select', options: Object.values(ButtonVariant) },
    size: { control: 'select', options: Object.values(ButtonSize) },
  },
} satisfies Meta<typeof ButtonLink>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = { args: { variant: ButtonVariant.Primary, size: ButtonSize.Sm } }
export const NewTab: Story = { args: { external: true, variant: ButtonVariant.Outline } }
