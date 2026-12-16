import { fireEvent, screen, waitFor } from '@testing-library/react'

import { HomeScreen } from '@components/HomeScreen/HomeScreen'
import * as drafts from '@requests/drafts.requests'
import * as emails from '@requests/emails.requests'
import * as mailboxes from '@requests/mailboxes.requests'
import * as meta from '@requests/meta.requests'
import * as overview from '@requests/overview.requests'

import { DETAIL, DRAFT, MAILBOXES, META, OVERVIEW, SUMMARY } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

afterEach(() => vi.restoreAllMocks())

describe('HomeScreen', () => {
  it('opens an email, edits the draft and approves it', async () => {
    vi.spyOn(meta, 'fetchMeta').mockResolvedValue(META)
    vi.spyOn(emails, 'fetchEmails').mockResolvedValue({ emails: [SUMMARY] })
    const fetchEmail = vi.spyOn(emails, 'fetchEmail').mockResolvedValue(DETAIL)
    const approve = vi
      .spyOn(drafts, 'approveDraft')
      .mockResolvedValue({ draft: { ...DRAFT, status: 'edited' }, outbox: null })

    renderWithProviders(<HomeScreen />)
    expect(screen.queryByRole('button', { name: 'Back to the list' })).not.toBeInTheDocument()

    fireEvent.click(await screen.findByText(SUMMARY.subject))
    const field = await screen.findByRole('textbox', { name: /Draft for/ })
    expect(fetchEmail).toHaveBeenCalledWith('email-1', expect.anything())

    fireEvent.change(field, { target: { value: 'Your order shipped yesterday.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Approve with my edits' }))
    await waitFor(() =>
      expect(approve).toHaveBeenCalledWith('draft-1', 'Your order shipped yesterday.'),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Back to the list' }))
    expect(await screen.findByRole('list', { name: 'Emails' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Draft for/ })).not.toBeInTheDocument()
  })

  it('closes an open email and shows the list when a folder is picked', async () => {
    vi.spyOn(meta, 'fetchMeta').mockResolvedValue(META)
    const fetchList = vi.spyOn(emails, 'fetchEmails').mockResolvedValue({ emails: [SUMMARY] })
    vi.spyOn(emails, 'fetchEmail').mockResolvedValue(DETAIL)

    renderWithProviders(<HomeScreen />)
    fireEvent.click(await screen.findByText(SUMMARY.subject))
    await screen.findByRole('textbox', { name: /Draft for/ })

    fireEvent.click(screen.getByRole('button', { name: /^Important/ }))

    expect(await screen.findByRole('list', { name: 'Emails' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Draft for/ })).not.toBeInTheDocument()
    await waitFor(() =>
      expect(fetchList).toHaveBeenLastCalledWith(
        expect.objectContaining({ view: 'important' }),
        expect.anything(),
      ),
    )
  })

  it('filters the list by a status and titles it with that status', async () => {
    vi.spyOn(meta, 'fetchMeta').mockResolvedValue(META)
    const fetchList = vi.spyOn(emails, 'fetchEmails').mockResolvedValue({ emails: [SUMMARY] })

    renderWithProviders(<HomeScreen />)
    await screen.findByText(SUMMARY.subject)
    fireEvent.click(screen.getByRole('button', { name: /^Awaiting review/ }))

    await waitFor(() =>
      expect(fetchList).toHaveBeenLastCalledWith(
        expect.objectContaining({ view: 'inbox', status: 'awaiting_review' }),
        expect.anything(),
      ),
    )
    expect(await screen.findByRole('heading', { name: 'Awaiting review' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Awaiting review/ }))
    await waitFor(() =>
      expect(fetchList).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: null }),
        expect.anything(),
      ),
    )
  })

  it('shows the error when the inbox cannot be loaded', async () => {
    vi.spyOn(meta, 'fetchMeta').mockResolvedValue(META)
    vi.spyOn(emails, 'fetchEmails').mockRejectedValue(new Error('Failed to fetch'))
    renderWithProviders(<HomeScreen />)
    expect(await screen.findByText('Network error. Check your connection.')).toBeInTheDocument()
  })

  it('offers to fetch emails for a connected mailbox when the inbox is empty', async () => {
    vi.spyOn(meta, 'fetchMeta').mockResolvedValue(META)
    vi.spyOn(emails, 'fetchEmails').mockResolvedValue({ emails: [] })
    const [first, ...rest] = MAILBOXES
    const connected = {
      ...first,
      id: first?.id ?? 'mailbox-1',
      name: first?.name ?? 'Support',
      defaultToneId: null,
      defaultInstructionId: null,
      enabled: true,
      connection: {
        provider: 'gmail' as const,
        host: 'imap.gmail.com',
        port: 993,
        username: 'me@gmail.com',
        folder: 'INBOX',
        draftsFolder: '[Gmail]/Drafts',
        lastSyncedAt: null,
        lastError: null,
      },
    }
    vi.spyOn(mailboxes, 'fetchMailboxes').mockResolvedValue({ mailboxes: [connected, ...rest] })
    vi.spyOn(overview, 'fetchOverview').mockResolvedValue({
      ...OVERVIEW,
      total: 0,
      spam: 0,
      trashed: 0,
      starred: 0,
      outbox: 0,
    })

    renderWithProviders(<HomeScreen />)

    expect(await screen.findByRole('button', { name: 'Fetch your emails' })).toBeInTheDocument()
    expect(screen.getAllByText('me@gmail.com').length).toBeGreaterThan(0)
  })

  it('does not offer to fetch when no mailbox is connected', async () => {
    vi.spyOn(meta, 'fetchMeta').mockResolvedValue(META)
    vi.spyOn(emails, 'fetchEmails').mockResolvedValue({ emails: [] })
    vi.spyOn(mailboxes, 'fetchMailboxes').mockResolvedValue({ mailboxes: MAILBOXES })

    renderWithProviders(<HomeScreen />)

    expect(await screen.findByText(/No emails yet/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Fetch your emails' })).not.toBeInTheDocument()
  })
})
