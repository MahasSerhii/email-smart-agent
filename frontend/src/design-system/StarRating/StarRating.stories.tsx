import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'

import { StarRating, type StarRatingProps } from './StarRating'

const meta = {
  title: 'Form/StarRating',
  component: StarRating,
  args: {
    value: 3,
    label: 'Rating',
    starLabel: (stars: number) => `${stars} of 5`,
    onChange: () => undefined,
  },
} satisfies Meta<typeof StarRating>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

const InteractiveRating = (args: StarRatingProps) => {
  const [value, setValue] = useState(0)
  return <StarRating {...args} value={value} onChange={setValue} />
}

export const Interactive: Story = { render: (args) => <InteractiveRating {...args} /> }
