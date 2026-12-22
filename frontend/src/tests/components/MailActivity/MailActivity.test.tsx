import { act, fireEvent, screen, waitFor } from '@testing-library/react'

import { MailActivity } from '@components/MailActivity/MailActivity'
import type { MailboxView } from '@generated/openapi'

import { MAILBOXES } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const BASE = MAILBOXES[0] as MailboxView
const CONNECTED: MailboxView = {
  ...BASE,
  connection: {
    provider: 'gmail',
    host: 'imap.gmail.com',
    port: 993,
    username: 'me@gmail.com',
    folder: 'INBOX',
    draftsFolder: '[Gmail]/Drafts',
    lastSyncedAt: null,
    lastError: null,
  },
}
const QUEUED = {
  id: '0b88594d-6b96-454e-8eab-4b0f2c7a1c11',
  toAddress: 'jana@example.cz',
  subject: 'Re: Order',
  body: 'On its way',
  createdAt: '2026-12-13T10:00:00Z',
  sendAt: '2026-12-13T10:00:05Z',
  sentAt: null,
  status: 'queued',
  origin: 'manual',
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('MailActivity', () => {
  it('fetches the connected mailbox on its own every 30 seconds', async () => {
    vi.useFakeTimers()
    const mock = vi.fn<typeof fetch>(async () => Response.json({ fetched: 0, limitReached: false }))
    vi.stubGlobal('fetch', mock)
    const onFetched = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(
      <MailActivity mailboxes={[CONNECTED]} sendingEnabled={false} onFetched={onFetched} />,
    )
    expect(mock).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000)
    })
    expect(String(mock.mock.calls[0]?.[0])).toContain(`/api/mailboxes/${CONNECTED.id}/sync`)
    expect(onFetched).toHaveBeenCalledTimes(1)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000)
    })
    expect(onFetched).toHaveBeenCalledTimes(2)
  })

  it('warns with a toast when a fetch hits the email limit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () => Response.json({ fetched: 1, limitReached: true })),
    )
    renderWithProviders(
      <MailActivity mailboxes={[CONNECTED]} sendingEnabled={false} onFetched={vi.fn()} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Fetch new emails' }))
    expect(
      await screen.findByText(/Email limit reached: some emails were not fetched/),
    ).toBeVisible()
  })

  it('does not fetch on its own without a connected mailbox', async () => {
    vi.useFakeTimers()
    const mock = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', mock)
    renderWithProviders(
      <MailActivity mailboxes={[BASE]} sendingEnabled={false} onFetched={vi.fn()} />,
    )
    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000)
    })
    expect(mock).not.toHaveBeenCalled()
  })

  it('cannot refresh when no mailbox is connected', () => {
    renderWithProviders(
      <MailActivity mailboxes={[BASE]} sendingEnabled={false} onFetched={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: 'Fetch new emails' })).toBeDisabled()
  })

  it('fetches every connected mailbox, shows the animation meanwhile and then reloads', async () => {
    let finish: (value: Response) => void = () => undefined
    const mock = vi.fn<typeof fetch>(() => new Promise<Response>((resolve) => (finish = resolve)))
    vi.stubGlobal('fetch', mock)
    const onFetched = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(
      <MailActivity mailboxes={[CONNECTED]} sendingEnabled={false} onFetched={onFetched} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Fetch new emails' }))
    expect(await screen.findByText('Fetching emails…')).toBeInTheDocument()
    expect(String(mock.mock.calls[0]?.[0])).toContain(`/api/mailboxes/${CONNECTED.id}/sync`)
    finish(Response.json({ fetched: 2, limitReached: false }))
    await waitFor(() => expect(onFetched).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.queryByText('Fetching emails…')).not.toBeInTheDocument())
  })

  it('shows that a reply is being sent while one waits in the outbox', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () => Response.json({ items: [QUEUED] })),
    )
    renderWithProviders(<MailActivity mailboxes={[CONNECTED]} sendingEnabled onFetched={vi.fn()} />)
    expect(await screen.findByText('Sending…', undefined, { timeout: 4000 })).toBeInTheDocument()
  })
})
