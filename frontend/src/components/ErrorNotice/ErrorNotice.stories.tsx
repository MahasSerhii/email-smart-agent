import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ApiError } from '@requests/api-error'

import { ErrorNotice } from './ErrorNotice'

const meta = { title: 'Feedback/ErrorNotice', component: ErrorNotice } satisfies Meta<
  typeof ErrorNotice
>

export default meta
type Story = StoryObj<typeof meta>

export const Network: Story = { args: { error: new Error('Failed to fetch') } }
export const TooManyEmails: Story = {
  args: {
    error: new ApiError({
      code: 'TOO_MANY_EMAILS',
      message: 'Limit of 50 emails reached',
      status: 409,
      requestId: '1a2b3c4d-0000',
    }),
  },
}
export const BudgetExceeded: Story = {
  args: {
    error: new ApiError({
      code: 'BUDGET_EXCEEDED',
      message: 'The demo budget is used up',
      status: 503,
      requestId: '1a2b3c4d-0000',
    }),
  },
}
