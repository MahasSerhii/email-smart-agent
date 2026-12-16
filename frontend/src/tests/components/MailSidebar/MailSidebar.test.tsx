import { fireEvent, screen } from '@testing-library/react'

import { MailSidebar } from '@components/MailSidebar/MailSidebar'
import { EmailStatus, EmailView } from '@constants/api.enums'
import { DEFAULT_EMAIL_QUERY, type EmailQuery } from '@requests/emails.requests'

import { LABELS, OVERVIEW } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const show = (query: EmailQuery = DEFAULT_EMAIL_QUERY, isOutboxOpen = false) => {
  const onOpenOutbox = vi.fn()
  const onChange = vi.fn()
  const onCompose = vi.fn()
  renderWithProviders(
    <MailSidebar
      query={query}
      overview={OVERVIEW}
      labels={LABELS}
      isOutboxOpen={isOutboxOpen}
      onOpenOutbox={onOpenOutbox}
      onChange={onChange}
      onCompose={onCompose}
    />,
  )
  return { onChange, onCompose, onOpenOutbox }
}

describe('MailSidebar', () => {
  it('opens the composer', () => {
    const { onCompose } = show()
    fireEvent.click(screen.getByRole('button', { name: 'Compose' }))
    expect(onCompose).toHaveBeenCalledTimes(1)
  })

  it('switches the view and shows the counts', () => {
    const { onChange } = show()
    expect(screen.getByRole('button', { name: /Important/ })).toHaveTextContent('2')
    expect(screen.getByRole('button', { name: /Spam/ })).toHaveTextContent('4')
    expect(screen.getByRole('button', { name: /^All/ })).toHaveTextContent('12')
    fireEvent.click(screen.getByRole('button', { name: /Deleted/ }))
    expect(onChange).toHaveBeenCalledWith({ view: EmailView.Trash, status: null })
    expect(screen.getByRole('button', { name: /Inbox/ })).toHaveAttribute('aria-current', 'page')
  })

  it('opens the outbox from the side menu', () => {
    const { onOpenOutbox } = show()
    const button = screen.getByRole('button', { name: /^Outbox/ })
    expect(button).toHaveTextContent('3')
    fireEvent.click(button)
    expect(onOpenOutbox).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('marks the outbox as the current page instead of the inbox', () => {
    show(DEFAULT_EMAIL_QUERY, true)
    expect(screen.getByRole('button', { name: /^Outbox/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: /^Inbox/ })).not.toHaveAttribute('aria-current')
  })

  it('folds and unfolds a section', () => {
    show()
    const toggle = screen.getByRole('button', { name: 'Collapse Mail' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(toggle)
    expect(screen.queryByRole('button', { name: /^Inbox/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Expand Mail' }))
    expect(screen.getByRole('button', { name: /^Inbox/ })).toBeInTheDocument()
  })

  it('folds the status section on its own', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Collapse Status' }))
    expect(screen.queryByText('Awaiting review')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Inbox/ })).toBeInTheDocument()
  })

  it('lists the folders in order: All first, Outbox after Inbox, no Mailboxes section', () => {
    show()
    const names = screen
      .getAllByRole('button')
      .map((button) => button.textContent ?? '')
      .filter((text) => /^(All|Inbox|Outbox|Important|Spam|Deleted)/.test(text))
    expect(names.map((text) => text.replace(/\d+$/, ''))).toEqual([
      'All',
      'Inbox',
      'Outbox',
      'Important',
      'Spam',
      'Deleted',
    ])
    expect(screen.queryByText('Mailboxes')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Starred/ })).not.toBeInTheDocument()
  })

  it('filters by label', () => {
    const { onChange } = show()
    const row = screen.getByRole('button', { name: /VIP/ })
    expect(row).toHaveTextContent('5')
    fireEvent.click(row)
    expect(onChange).toHaveBeenCalledWith({ labelId: 'label-1' })
  })

  it('shows a count on every status row and filters by it', () => {
    const { onChange } = show()
    expect(screen.getByRole('button', { name: /Awaiting review/ })).toHaveTextContent('3')
    expect(screen.getByRole('button', { name: /Failed/ })).toHaveTextContent('1')
    fireEvent.click(screen.getByRole('button', { name: /Approved/ }))
    expect(onChange).toHaveBeenCalledWith({
      view: EmailView.Inbox,
      status: EmailStatus.Approved,
    })
  })

  it('clears the status when the active status row is clicked again', () => {
    const { onChange } = show({ ...DEFAULT_EMAIL_QUERY, status: EmailStatus.Failed })
    const row = screen.getByRole('button', { name: /Failed/ })
    expect(row).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: /^Inbox/ })).not.toHaveAttribute('aria-current')
    fireEvent.click(row)
    expect(onChange).toHaveBeenCalledWith({ status: null })
  })
})
