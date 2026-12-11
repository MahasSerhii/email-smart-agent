import { fireEvent, screen, waitFor } from '@testing-library/react'

import { AccountPanel } from '@components/AccountPanel/AccountPanel'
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

describe('AccountPanel', () => {
  it('shows the connected address, server and folder', () => {
    renderWithProviders(<AccountPanel mailboxes={[CONNECTED]} onChanged={vi.fn()} />)
    expect(screen.getByText('me@gmail.com')).toBeInTheDocument()
    expect(screen.getByText(/imap\.gmail\.com · INBOX/)).toBeInTheDocument()
    expect(screen.getByText('Not synced yet.')).toBeInTheDocument()
  })

  it('tells how to connect when nothing is connected', () => {
    renderWithProviders(<AccountPanel mailboxes={[BASE]} onChanged={vi.fn()} />)
    expect(screen.getByText(/GMAIL_IMAP_USER/)).toBeInTheDocument()
  })

  it('shows the last error code as text', () => {
    const failed: MailboxView = {
      ...CONNECTED,
      connection: {
        ...(CONNECTED.connection as NonNullable<MailboxView['connection']>),
        lastError: 'MAIL_AUTH_FAILED',
      },
    }
    renderWithProviders(<AccountPanel mailboxes={[failed]} onChanged={vi.fn()} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('Connection problem')).toBeInTheDocument()
  })

  it('tests the login once per click', async () => {
    const mock = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', mock)
    renderWithProviders(<AccountPanel mailboxes={[CONNECTED]} onChanged={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Test login' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(await screen.findByText('Login works.')).toBeInTheDocument()
    await waitFor(() => expect(mock).toHaveBeenCalledTimes(1))
    expect(String(mock.mock.calls[0]?.[0])).toContain('/connection/test')
  })
})
