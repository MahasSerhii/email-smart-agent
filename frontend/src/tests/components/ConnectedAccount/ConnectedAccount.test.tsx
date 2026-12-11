import { screen } from '@testing-library/react'

import { ConnectedAccount } from '@components/ConnectedAccount/ConnectedAccount'
import type { ConnectionView, MailboxView } from '@generated/openapi'

import { MAILBOXES } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const BASE = MAILBOXES[0] as MailboxView
const CONNECTION: ConnectionView = {
  provider: 'gmail',
  host: 'imap.gmail.com',
  port: 993,
  username: 'me@gmail.com',
  folder: 'INBOX',
  draftsFolder: '[Gmail]/Drafts',
  lastSyncedAt: null,
  lastError: null,
}

describe('ConnectedAccount', () => {
  it('shows nothing when no mailbox is connected', () => {
    renderWithProviders(<ConnectedAccount mailboxes={[{ ...BASE, connection: null }]} />)
    expect(screen.queryByText('Connected')).not.toBeInTheDocument()
    expect(screen.queryByText('Connection problem')).not.toBeInTheDocument()
  })

  it('shows the connected address', () => {
    renderWithProviders(<ConnectedAccount mailboxes={[{ ...BASE, connection: CONNECTION }]} />)
    expect(screen.getByText('Connected')).toBeInTheDocument()
    expect(screen.getByText('me@gmail.com')).toBeInTheDocument()
  })

  it('flags a connection that last failed', () => {
    const failed = { ...CONNECTION, lastError: 'MAIL_AUTH_FAILED' as const }
    renderWithProviders(<ConnectedAccount mailboxes={[{ ...BASE, connection: failed }]} />)
    expect(screen.getByText('Connection problem')).toBeInTheDocument()
  })

  it('counts further connected mailboxes', () => {
    const second = { ...BASE, id: 'mailbox-2', connection: CONNECTION }
    renderWithProviders(
      <ConnectedAccount mailboxes={[{ ...BASE, connection: CONNECTION }, second]} />,
    )
    expect(screen.getByText('+1')).toBeInTheDocument()
  })
})
