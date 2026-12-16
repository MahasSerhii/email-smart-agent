import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Pagination } from './Pagination'

const meta = {
  title: 'UI/Pagination',
  component: Pagination,
  args: {
    rangeLabel: '11-20 of 42',
    previousLabel: 'Previous page',
    nextLabel: 'Next page',
    hasPrevious: true,
    hasNext: true,
    onPrevious: () => undefined,
    onNext: () => undefined,
  },
} satisfies Meta<typeof Pagination>

export default meta
type Story = StoryObj<typeof meta>

export const Middle: Story = {}
export const FirstPage: Story = { args: { hasPrevious: false, rangeLabel: '1-10 of 42' } }
export const LastPage: Story = { args: { hasNext: false, rangeLabel: '41-42 of 42' } }
