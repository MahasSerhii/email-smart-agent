import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { BarChart, BarDirection, BarTone } from './BarChart'

const segments = (input: number, output: number) => [
  { value: input, tone: BarTone.Primary, title: `${input} in` },
  { value: output, tone: BarTone.Accent, title: `${output} out` },
]

const meta = {
  title: 'UI/BarChart',
  component: BarChart,
  args: { ariaLabel: 'Tokens per day' },
} satisfies Meta<typeof BarChart>

export default meta
type Story = StoryObj<typeof meta>

export const Columns: Story = {
  args: {
    direction: BarDirection.Columns,
    items: [
      { label: '12-05', caption: '5 000 tokens', segments: segments(4000, 1000) },
      { label: '12-06', caption: '0 tokens', segments: segments(0, 0) },
      { label: '12-07', caption: '9 000 tokens', segments: segments(7000, 2000) },
      { label: '12-08', caption: '2 000 tokens', segments: segments(1500, 500) },
    ],
  },
}

export const Rows: Story = {
  args: {
    direction: BarDirection.Rows,
    items: [
      { label: 'gpt-4o-mini', caption: 'Answers · 12 000 tokens', segments: segments(9000, 3000) },
      {
        label: 'text-embedding-3-small',
        caption: 'Embeddings · 4 000 tokens',
        segments: segments(4000, 0),
      },
    ],
  },
}
