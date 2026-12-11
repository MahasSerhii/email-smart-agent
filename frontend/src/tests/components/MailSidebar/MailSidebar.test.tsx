import { fireEvent, screen } from '@testing-library/react'

import { MailSidebar } from '@components/MailSidebar/MailSidebar'
import { EmailView } from '@constants/api.enums'
import { DEFAULT_EMAIL_QUERY, type EmailQuery } from '@requests/emails.requests'

import { LABELS, OVERVIEW } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const show = (query: EmailQuery = DEFAULT_EMAIL_QUERY) => {
  const onChange = vi.fn()
  const onCompose = vi.fn()
  renderWithProviders(
    <MailSidebar
      query={query}
      overview={OVERVIEW}
      labels={LABELS}
      sendingEnabled={false}
      onChange={onChange}
      onCompose={onCompose}
    />,
  )
  return { onChange, onCompose }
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
    expect(onChange).toHaveBeenCalledWith({ view: EmailView.Trash })
    expect(screen.getByRole('button', { name: /Inbox/ })).toHaveAttribute('aria-current', 'page')
  })

  it('opens the outbox from the side menu', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Outbox' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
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
    fireEvent.click(screen.getByRole('button', { name: 'VIP' }))
    expect(onChange).toHaveBeenCalledWith({ labelId: 'label-1' })
  })

  it('shows the status counts', () => {
    show()
    expect(screen.getByRole('region', { name: 'Overview' })).toHaveTextContent('Awaiting review')
  })
})
