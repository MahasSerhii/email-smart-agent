import { screen } from '@testing-library/react'

import { EmailBadges } from '@components/EmailBadges/EmailBadges'
import { BadgeKey, EmailCategory, ThreadStatus, Urgency } from '@constants/api.enums'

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
})
