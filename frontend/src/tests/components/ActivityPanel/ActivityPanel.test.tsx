import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ActivityPanel } from '@components/ActivityPanel/ActivityPanel'
import { AuditAction } from '@constants/api.enums'
import type { ActivityEvent } from '@generated/openapi'
import * as requests from '@requests/activity.requests'

import { renderWithProviders } from '../../helpers/render'

const EVENT_ID = '8a3b6d0e-5f0a-4c52-9d3e-0a1b2c3d4e5f'
const EMAIL_ID = '1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9'

const event = (action: AuditAction, subject: string, id = EVENT_ID): ActivityEvent => ({
  id,
  action,
  createdAt: '2026-12-16T10:00:00Z',
  emailId: EMAIL_ID,
  subject,
  fromAddress: 'anna@example.com',
})

describe('ActivityPanel', () => {
  it('shows one row per event and opens the email on click', async () => {
    vi.spyOn(requests, 'fetchActivity').mockResolvedValue({
      items: [event(AuditAction.AutoReplyQueued, 'Order status')],
      total: 1,
    })
    const onOpenEmail = vi.fn()
    renderWithProviders(<ActivityPanel onOpenEmail={onOpenEmail} />)
    const row = await screen.findByRole('button', { name: /Order status/ })
    expect(row).toHaveTextContent('Automatic reply queued')
    await userEvent.click(row)
    expect(onOpenEmail).toHaveBeenCalledWith(EMAIL_ID)
  })

  it('pages through the events', async () => {
    const fetch = vi
      .spyOn(requests, 'fetchActivity')
      .mockResolvedValueOnce({ items: [event(AuditAction.EmailReceived, 'First')], total: 11 })
      .mockResolvedValueOnce({
        items: [event(AuditAction.MailSent, 'Second', '2c3d4e5f-6071-4829-a3b4-c5d6e7f8091a')],
        total: 11,
      })
    renderWithProviders(<ActivityPanel onOpenEmail={vi.fn()} />)
    await screen.findByText(/First/)
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await screen.findByText(/Second/)
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(1, 10, expect.anything()))
  })

  it('says when nothing has happened', async () => {
    vi.spyOn(requests, 'fetchActivity').mockResolvedValue({ items: [], total: 0 })
    renderWithProviders(<ActivityPanel onOpenEmail={vi.fn()} />)
    expect(await screen.findByText('Nothing has happened yet.')).toBeInTheDocument()
  })
})
