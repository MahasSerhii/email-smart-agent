import { fireEvent, screen, waitFor } from '@testing-library/react'

import { FetchEmailsPanel } from '@components/FetchEmailsPanel/FetchEmailsPanel'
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

afterEach(() => vi.unstubAllGlobals())

const stub = (body: object) => {
  const mock = vi.fn<typeof fetch>(async () => Response.json(body))
  vi.stubGlobal('fetch', mock)
  return mock
}

const setDates = (since: string, until: string) => {
  fireEvent.change(screen.getByLabelText('From'), { target: { value: since } })
  fireEvent.change(screen.getByLabelText('To'), { target: { value: until } })
}

describe('FetchEmailsPanel', () => {
  it('names the connected account and sends the chosen period', async () => {
    const mock = stub({ fetched: 3, limitReached: false })
    const onChanged = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(<FetchEmailsPanel mailbox={CONNECTED} onChanged={onChanged} />)
    expect(screen.getByText(/me@gmail\.com/)).toBeInTheDocument()

    setDates('2026-11-01', '2026-11-30')
    fireEvent.click(screen.getByRole('button', { name: 'Fetch your emails' }))

    await waitFor(() => expect(onChanged).toHaveBeenCalled())
    const call = mock.mock.calls[0]
    expect(String(call?.[0])).toContain(`/api/mailboxes/${CONNECTED.id}/sync`)
    expect(call?.[1]?.method).toBe('POST')
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({
      since: '2026-11-01',
      until: '2026-11-30',
    })
  })

  it('blocks the button when the start is after the end', () => {
    renderWithProviders(<FetchEmailsPanel mailbox={CONNECTED} onChanged={vi.fn()} />)
    setDates('2026-12-05', '2026-12-01')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The start date must not be after the end date.',
    )
    expect(screen.getByRole('button', { name: 'Fetch your emails' })).toBeDisabled()
  })

  it('says so when the period has no emails and blocks a second click while working', async () => {
    let finish: (response: Response) => void = () => undefined
    const mock = vi.fn<typeof fetch>(() => new Promise<Response>((resolve) => (finish = resolve)))
    vi.stubGlobal('fetch', mock)
    renderWithProviders(<FetchEmailsPanel mailbox={CONNECTED} onChanged={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Fetch your emails' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(mock).toHaveBeenCalledTimes(1)
    expect(button).toBeDisabled()
    finish(Response.json({ fetched: 0, limitReached: false }))
    expect(await screen.findByText(/No emails found for this period/)).toBeInTheDocument()
  })
})
