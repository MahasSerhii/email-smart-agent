import type { OutboxItem } from '@generated/openapi'
import { fireEvent, screen } from '@testing-library/react'

import { OutboxCard } from '@components/OutboxCard/OutboxCard'
import * as requests from '@requests/meta.requests'

import { renderWithProviders } from '../../helpers/render'

afterEach(() => vi.restoreAllMocks())

const ITEM: OutboxItem = {
  id: '6f8fad5b-d9cb-469f-a165-70867728950e',
  toAddress: 'jana@example.cz',
  subject: 'Re: Where is my order?',
  body: 'Your order has shipped.',
  createdAt: '2026-12-10T09:00:00Z',
  sendAt: null,
  sentAt: null,
  status: 'saved',
  origin: 'manual',
}

describe('OutboxCard', () => {
  it('lists approved replies as a normal list', async () => {
    vi.spyOn(requests, 'fetchOutbox').mockResolvedValue({ items: [ITEM] })
    renderWithProviders(<OutboxCard />)
    expect(await screen.findByText('Re: Where is my order?')).toBeInTheDocument()
    expect(screen.getByText(/To: jana@example.cz/)).toBeInTheDocument()
    expect(screen.queryByText(/switched off/)).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the origin badge and a Stop button for a message that waits', async () => {
    const waiting: OutboxItem = {
      ...ITEM,
      status: 'queued',
      origin: 'auto',
      sendAt: new Date(Date.now() + 5000).toISOString(),
    }
    vi.spyOn(requests, 'fetchOutbox').mockResolvedValue({ items: [waiting] })
    renderWithProviders(<OutboxCard />)
    expect(await screen.findByText('Agent')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument()
  })

  it('shows an empty state', async () => {
    vi.spyOn(requests, 'fetchOutbox').mockResolvedValue({ items: [] })
    renderWithProviders(<OutboxCard />)
    expect(await screen.findByText(/Nothing here yet/)).toBeInTheDocument()
  })
})

describe('OutboxCard search and order', () => {
  const second: OutboxItem = {
    ...ITEM,
    id: '7f8fad5b-d9cb-469f-a165-70867728950e',
    subject: 'Re: Invoice',
    toAddress: 'karel@example.cz',
    createdAt: '2026-12-11T09:00:00Z',
  }

  it('filters the list by what the user types', async () => {
    vi.spyOn(requests, 'fetchOutbox').mockResolvedValue({ items: [ITEM, second] })
    renderWithProviders(<OutboxCard />)
    expect(await screen.findByText('Re: Invoice')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Search the outbox'), { target: { value: 'karel' } })
    expect(screen.queryByText('Re: Where is my order?')).not.toBeInTheDocument()
    expect(screen.getByText('Re: Invoice')).toBeInTheDocument()
  })

  it('lists the newest first and can flip the order', async () => {
    vi.spyOn(requests, 'fetchOutbox').mockResolvedValue({ items: [ITEM, second] })
    renderWithProviders(<OutboxCard />)
    await screen.findByText('Re: Invoice')
    const titles = () =>
      screen.getAllByRole('listitem').map((row) => row.querySelector('span')?.textContent)
    expect(titles()).toEqual(['Re: Invoice', 'Re: Where is my order?'])
    fireEvent.click(screen.getByRole('button', { name: /Newest|Descending|Oldest|Ascending/ }))
    expect(titles()).toEqual(['Re: Where is my order?', 'Re: Invoice'])
  })
})
