import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'

import { GlobeIcon } from '../Icons/Icons'
import { DropdownMenu, type DropdownMenuProps } from './DropdownMenu'

const OPTIONS = [
  { value: 'en', label: 'English', badge: 'EN' },
  { value: 'uk', label: 'Українська', badge: 'UA' },
  { value: 'cs', label: 'Čeština', badge: 'CS' },
  { value: 'de', label: 'Deutsch', badge: 'DE' },
]

const Controlled = (args: DropdownMenuProps) => {
  const [value, setValue] = useState(args.value)
  return <DropdownMenu {...args} value={value} onChange={setValue} />
}

const meta = {
  title: 'Forms/DropdownMenu',
  component: DropdownMenu,
  args: {
    label: 'Language',
    value: 'en',
    options: OPTIONS,
    onChange: () => undefined,
    icon: <GlobeIcon className="size-4" />,
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof DropdownMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
