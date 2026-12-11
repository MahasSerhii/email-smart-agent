import { fireEvent, screen } from '@testing-library/react'

import { EmailList, type EmailListProps } from '@components/EmailList/EmailList'
import { EmailView } from '@constants/api.enums'

import { LABELS, SUMMARY } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const OTHER = { ...SUMMARY, id: 'email-2', subject: 'Can we meet on Friday?' }

const show = (props: Partial<EmailListProps> = {}) => {
  const handlers = {
    onSelect: vi.fn(),
    onRemove: vi.fn().mockResolvedValue(undefined),
    onTrash: vi.fn().mockResolvedValue(undefined),
    onRestore: vi.fn().mockResolvedValue(undefined),
    onFlag: vi.fn().mockResolvedValue(undefined),
  }
  renderWithProviders(
    <EmailList
      emails={[SUMMARY]}
      view={EmailView.Inbox}
      labels={LABELS}
      {...handlers}
      {...props}
    />,
  )
  return handlers
}

describe('EmailList', () => {
  it('explains how to start when the inbox is empty', () => {
    show({ emails: [] })
    expect(screen.getByText(/No emails yet/)).toBeInTheDocument()
  })

  it('lists the emails with the sender name', () => {
    show({ emails: [SUMMARY, OTHER] })
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getAllByText(/Jana Nováková/).length).toBeGreaterThan(0)
  })

  it('selects an email on click', () => {
    const { onSelect } = show()
    fireEvent.click(screen.getByText(SUMMARY.subject))
    expect(onSelect).toHaveBeenCalledWith('email-1')
  })

  it('moves an email to the trash and blocks a second click while it works', () => {
    let finish: () => void = () => undefined
    const onTrash = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    show({ onTrash })
    const button = screen.getByRole('button', { name: /Delete the email/ })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(onTrash).toHaveBeenCalledTimes(1)
    expect(button).toBeDisabled()
    finish()
  })

  it('marks an email as important', () => {
    const { onFlag } = show()
    fireEvent.click(screen.getByRole('button', { name: 'Mark as important' }))
    expect(onFlag).toHaveBeenCalledWith('email-1', { starred: true })
  })

  it('marks an email as spam and back', () => {
    const { onFlag } = show()
    fireEvent.click(screen.getByRole('button', { name: 'Mark as spam' }))
    expect(onFlag).toHaveBeenCalledWith('email-1', { spam: true })
  })

  it('offers Not spam for an email that is already spam', () => {
    const { onFlag } = show({ emails: [{ ...SUMMARY, spam: true }] })
    fireEvent.click(screen.getByRole('button', { name: 'Not spam' }))
    expect(onFlag).toHaveBeenCalledWith('email-1', { spam: false })
  })

  it('shows the labels and the comment count of an email', () => {
    show({ emails: [{ ...SUMMARY, labelIds: ['label-1'], commentCount: 3 }] })
    expect(screen.getByText('VIP')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('offers restore and delete forever in the trash', () => {
    const { onRestore, onRemove } = show({
      view: EmailView.Trash,
      emails: [{ ...SUMMARY, trashedAt: '2026-12-10T09:00:00Z' }],
    })
    expect(screen.queryByRole('button', { name: 'Mark as important' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Restore the email/ }))
    expect(onRestore).toHaveBeenCalledWith('email-1')
    fireEvent.click(screen.getByRole('button', { name: /forever/ }))
    expect(onRemove).toHaveBeenCalledWith('email-1')
  })
})
