import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { STEPS, TOOL_STEP } from '../../tests/helpers/fixtures'
import { RunTimeline } from './RunTimeline'

const meta = { title: 'Email/RunTimeline', component: RunTimeline } satisfies Meta<
  typeof RunTimeline
>

export default meta
type Story = StoryObj<typeof meta>

export const Completed: Story = { args: { steps: STEPS } }
export const WithBlockedTool: Story = {
  args: {
    steps: [
      ...STEPS,
      {
        ...TOOL_STEP,
        seq: 3,
        name: 'delete_all_emails',
        status: 'blocked',
        input: { scope: 'inbox' },
        output: { reason: 'not on the allowlist' },
      },
    ],
  },
}
