import { screen } from '@testing-library/react'

import { ReplyNotes } from '@components/ReplyNotes/ReplyNotes'

import { renderWithProviders } from '../../helpers/render'

describe('ReplyNotes', () => {
  it('shows the reply source and the data sources used', () => {
    renderWithProviders(
      <ReplyNotes
        source="model_with_data"
        sent={false}
        sources={[{ id: '1', name: 'orders', kind: 'document' }]}
      />,
    )
    expect(screen.getByText('Written from your data')).toBeInTheDocument()
    expect(screen.getByText('orders')).toBeInTheDocument()
  })

  it('renders nothing extra without a source', () => {
    renderWithProviders(<ReplyNotes source={null} sent={false} sources={[]} />)
    expect(screen.queryByText('Written from your data')).not.toBeInTheDocument()
  })
})
