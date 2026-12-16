import { useState, type ComponentProps } from 'react'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { DictatedTextarea } from './DictatedTextarea'

const meta = {
  title: 'Email/DictatedTextarea',
  component: DictatedTextarea,
  args: { value: '', onValueChange: () => undefined, placeholder: 'Write or dictate' },
} satisfies Meta<typeof DictatedTextarea>

export default meta
type Story = StoryObj<typeof meta>

const DictatedStory = (args: ComponentProps<typeof DictatedTextarea>) => {
  const [value, setValue] = useState('')
  return <DictatedTextarea {...args} value={value} onValueChange={setValue} />
}

export const Default: Story = {
  render: (args) => <DictatedStory {...args} />,
}
