import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { PriorityPanel } from './PriorityPanel'

const meta = { title: 'Review/PriorityPanel', component: PriorityPanel } satisfies Meta<
  typeof PriorityPanel
>
export default meta

export const Critical: StoryObj<typeof meta> = {
  args: {
    priority: {
      score: 65,
      level: { id: 'l1', name: 'Critical', color: 'red', minScore: 60 },
      reasons: [
        { ruleId: 'r1', name: 'Urgent words', score: 30 },
        { ruleId: 'r2', name: 'New email', score: 10 },
        { ruleId: 'r3', name: 'Another email from this sender today', score: 25 },
      ],
    },
  },
}

export const NoReasons: StoryObj<typeof meta> = {
  args: { priority: { score: 0, level: null, reasons: [] } },
}
