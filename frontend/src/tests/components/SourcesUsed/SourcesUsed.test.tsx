import { screen } from '@testing-library/react'

import { SourcesUsed } from '@components/SourcesUsed/SourcesUsed'
import { SourceKind } from '@constants/api.enums'

import { renderWithProviders } from '../../helpers/render'

const PRICE_LIST = {
  id: '0b88594d-6b96-454e-8eab-4b0f2c7a1c11',
  name: 'Price list',
  kind: SourceKind.Spreadsheet,
}

describe('SourcesUsed', () => {
  it('names every source the agent used', () => {
    renderWithProviders(<SourcesUsed sources={[PRICE_LIST]} />)
    expect(screen.getByText('Sources used')).toBeInTheDocument()
    expect(screen.getByText('Price list')).toBeInTheDocument()
  })

  it('renders nothing when no source was used', () => {
    renderWithProviders(<SourcesUsed sources={[]} />)
    expect(screen.queryByText('Sources used')).not.toBeInTheDocument()
  })
})
