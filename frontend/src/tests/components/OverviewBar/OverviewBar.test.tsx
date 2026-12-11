import { screen } from '@testing-library/react'

import { OverviewBar } from '@components/OverviewBar/OverviewBar'

import { OVERVIEW } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

describe('OverviewBar', () => {
  it('shows nothing until the overview is loaded', () => {
    renderWithProviders(<OverviewBar overview={null} />)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('shows the counts', () => {
    renderWithProviders(<OverviewBar overview={OVERVIEW} />)
    const region = screen.getByRole('region', { name: 'Overview' })
    expect(region).toHaveTextContent('8')
    expect(region).toHaveTextContent('Awaiting review')
  })
})
