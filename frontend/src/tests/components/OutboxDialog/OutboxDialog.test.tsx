import { screen } from '@testing-library/react'

import { OutboxDialog } from '@components/OutboxDialog/OutboxDialog'
import * as requests from '@requests/meta.requests'

import { renderWithProviders } from '../../helpers/render'

afterEach(() => vi.restoreAllMocks())

const ITEM = {
  id: 'o1',
  toAddress: 'jana@example.cz',
  subject: 'Re: Where is my order?',
  body: 'Your order has shipped.',
  createdAt: '2026-12-10T09:00:00Z',
  sentAt: null,
}

describe('OutboxDialog', () => {
  it('lists approved replies and says nothing is really sent', async () => {
    vi.spyOn(requests, 'fetchOutbox').mockResolvedValue({ items: [ITEM] })
    renderWithProviders(<OutboxDialog open sendingEnabled={false} onClose={vi.fn()} />)
    expect(await screen.findByText('Re: Where is my order?')).toBeInTheDocument()
    expect(screen.getByText(/To: jana@example.cz/)).toBeInTheDocument()
    expect(screen.getByText(/Real sending is not built/)).toBeInTheDocument()
  })

  it('shows an empty state', async () => {
    vi.spyOn(requests, 'fetchOutbox').mockResolvedValue({ items: [] })
    renderWithProviders(<OutboxDialog open sendingEnabled={false} onClose={vi.fn()} />)
    expect(await screen.findByText(/Nothing here yet/)).toBeInTheDocument()
  })

  it('does not call the server while closed', () => {
    const fetchOutbox = vi.spyOn(requests, 'fetchOutbox')
    renderWithProviders(<OutboxDialog open={false} sendingEnabled={false} onClose={vi.fn()} />)
    expect(fetchOutbox).not.toHaveBeenCalled()
  })
})
