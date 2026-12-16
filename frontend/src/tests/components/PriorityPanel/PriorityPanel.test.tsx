import { screen } from '@testing-library/react'

import { PriorityPanel } from '@components/PriorityPanel/PriorityPanel'

import { DETAIL } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

describe('PriorityPanel', () => {
  it('shows the score, the level and each reason with its points', () => {
    renderWithProviders(<PriorityPanel priority={DETAIL.priority} />)
    expect(screen.getByLabelText('Priority score')).toHaveTextContent('40')
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(screen.getByText('Urgent words')).toBeInTheDocument()
    expect(screen.getByText('+30')).toBeInTheDocument()
    expect(screen.getByText('+10')).toBeInTheDocument()
  })

  it('explains an empty result', () => {
    renderWithProviders(<PriorityPanel priority={{ score: 0, level: null, reasons: [] }} />)
    expect(screen.getByText('No rules matched this email.')).toBeInTheDocument()
  })
})
