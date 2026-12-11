import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { DETAIL, RUN } from '../../tests/helpers/fixtures'
import { ReviewNotices } from './ReviewNotices'

const meta = { title: 'Email/ReviewNotices', component: ReviewNotices } satisfies Meta<
  typeof ReviewNotices
>

export default meta
type Story = StoryObj<typeof meta>

export const Escalated: Story = {
  args: {
    detail: {
      ...DETAIL,
      run: { ...RUN, status: 'escalated', error: 'Legal emails always go to a person.' },
    },
  },
}
export const Failed: Story = {
  args: { detail: { ...DETAIL, run: { ...RUN, status: 'failed', error: 'The model timed out.' } } },
}
export const Injection: Story = {
  args: { detail: { ...DETAIL, email: { ...DETAIL.email, injectionSuspected: true } } },
}
