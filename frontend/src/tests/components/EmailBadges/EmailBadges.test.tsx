import { screen } from '@testing-library/react'

import { EmailBadges } from '@components/EmailBadges/EmailBadges'

import { renderWithProviders } from '../../helpers/render'

const BASE = {
  category: null,
  urgency: null,
  language: null,
  injectionSuspected: false,
  runStatus: null,
  draftStatus: null,
} as const

describe('EmailBadges', () => {
  it('shows the classification and statuses', () => {
    renderWithProviders(
      <EmailBadges
        {...BASE}
        category="complaint"
        urgency="high"
        language="de"
        runStatus="completed"
        draftStatus="pending"
      />,
    )
    expect(screen.getByText('Complaint')).toBeInTheDocument()
    expect(screen.getByText('High urgency')).toBeInTheDocument()
    expect(screen.getByText('DE')).toBeInTheDocument()
    expect(screen.getByText('Draft ready')).toBeInTheDocument()
    expect(screen.getByText('Awaiting review')).toBeInTheDocument()
  })

  it('shows nothing before the agent has classified the email', () => {
    const { container } = renderWithProviders(<EmailBadges {...BASE} />)
    expect(container.querySelectorAll('span')).toHaveLength(0)
  })

  it('warns about suspicious instructions', () => {
    renderWithProviders(<EmailBadges {...BASE} injectionSuspected />)
    expect(screen.getByText('Suspicious instructions')).toBeInTheDocument()
  })
})
