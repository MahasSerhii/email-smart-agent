import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { FormField } from '../FormField/FormField'
import { Input, Textarea } from './Fields'

const meta = {
  title: 'UI/Fields',
  component: FormField,
  args: { id: 'demo', label: 'Label', children: null },
} satisfies Meta<typeof FormField>

export default meta
type Story = StoryObj<typeof meta>

export const TextInput: Story = {
  args: { children: <Input id="demo" placeholder="Type here" /> },
}

export const WithError: Story = {
  args: { error: 'This field is required.', children: <Input id="demo" invalid /> },
}

export const TextArea: Story = {
  args: { hint: 'Hint text', children: <Textarea id="demo" placeholder="Longer text" /> },
}
