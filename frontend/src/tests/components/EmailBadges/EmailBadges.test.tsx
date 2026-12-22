import { screen } from '@testing-library/react'

import { EmailBadges } from '@components/EmailBadges/EmailBadges'
import { BadgeKey, DraftStatus, EmailCategory, ThreadStatus, Urgency } from '@constants/api.enums'

import { I18nProvider } from '@contexts/I18nContext'

import { renderWithProviders } from '../../helpers/render'

const base = {
  category: EmailCategory.OrderStatus,
  urgency: Urgency.Low,
  language: 'en',
  injectionSuspected: false,
  runStatus: null,
  draftStatus: null,
  threadStatus: ThreadStatus.Pending,
}

describe('EmailBadges', () => {
  it('shows every badge with a description tooltip, including the thread status', () => {
    renderWithProviders(<EmailBadges {...base} />)
    expect(screen.getByText('Pending')).toHaveAttribute('title', expect.stringMatching(/Waiting/))
    expect(screen.getByText('Low urgency')).toHaveAttribute('title')
    expect(screen.getByText('Order status')).toHaveAttribute('title')
  })

  it('hides the badges the user switched off', () => {
    renderWithProviders(
      <EmailBadges {...base} hidden={new Set([BadgeKey.UrgencyLow, BadgeKey.ThreadPending])} />,
    )
    expect(screen.queryByText('Low urgency')).not.toBeInTheDocument()
    expect(screen.queryByText('Pending')).not.toBeInTheDocument()
    expect(screen.getByText('Order status')).toBeInTheDocument()
  })

  it('says whether an approved reply has left the outbox', () => {
    const approved = { ...base, draftStatus: DraftStatus.Approved }
    const { rerender } = renderWithProviders(<EmailBadges {...approved} outboxStatus="sent" />)
    expect(screen.getByText('Sent')).toBeInTheDocument()
    rerender(
      <I18nProvider>
        <EmailBadges {...approved} outboxStatus="failed" />
      </I18nProvider>,
    )
    expect(screen.getByText('Not sent')).toBeInTheDocument()
  })

  it('counts down while the reply waits to be sent', () => {
    const approved = { ...base, draftStatus: DraftStatus.Approved }
    const soon = new Date(Date.now() + 10_000).toISOString()
    renderWithProviders(<EmailBadges {...approved} outboxStatus="queued" outboxSendAt={soon} />)
    expect(screen.getByText(/Sending in \d+ s/)).toBeInTheDocument()
  })
})
