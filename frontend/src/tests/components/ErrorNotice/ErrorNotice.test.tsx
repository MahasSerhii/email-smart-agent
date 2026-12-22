import { render, screen } from '@testing-library/react'

import type { ErrorCode } from '@generated/openapi'
import { I18nProvider } from '@contexts/I18nContext'
import { ToastProvider } from '@contexts/ToastContext'
import { ApiError } from '@requests/api-error'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'

const show = (error: ApiError) =>
  render(
    <I18nProvider>
      <ToastProvider>
        <ErrorNotice error={error} />
      </ToastProvider>
    </I18nProvider>,
  )

const LIMIT_ERRORS: Array<{ code: ErrorCode; status: number; text: string }> = [
  {
    code: 'TOO_MANY_EMAILS',
    status: 409,
    text: 'Conversation limit reached. Delete one first.',
  },
  {
    code: 'RUN_IN_PROGRESS',
    status: 409,
    text: 'The agent is still working on this email.',
  },
  {
    code: 'BUDGET_EXCEEDED',
    status: 503,
    text: 'The demo budget for this month is used up.',
  },
]

describe('ErrorNotice toast for limit errors', () => {
  it.each(LIMIT_ERRORS)(
    'shows the readable text and the error number for $code',
    ({ code, status, text }) => {
      show(new ApiError({ code, message: 'server text', status, requestId: 'abcdef12-0000' }))
      expect(screen.getByText(text)).toBeInTheDocument()
      expect(screen.getByText(new RegExp(`${status} · ${code}`))).toBeInTheDocument()
      expect(screen.queryByText('server text')).not.toBeInTheDocument()
    },
  )

  it('keeps the personal limit and the full server apart', () => {
    show(new ApiError({ code: 'RUN_IN_PROGRESS', message: 'x', status: 409 }))
    expect(screen.queryByText(/Delete one first/)).not.toBeInTheDocument()
  })
})
