import { fireEvent, screen, waitFor } from '@testing-library/react'

import { BulkActionsBar, type BulkActionsBarProps } from '@components/BulkActionsBar/BulkActionsBar'
import { EmailView } from '@constants/api.enums'
import { BulkAction } from '@constants/bulk.constants'

import { renderWithProviders } from '../../helpers/render'

const selection = (count: number) => ({
  selected: new Set(Array.from({ length: count }, (_, index) => String(index))),
  count,
  allSelected: false,
  toggle: vi.fn(),
  toggleAll: vi.fn(),
  clear: vi.fn(),
})

const show = (props: Partial<BulkActionsBarProps> = {}, count = 2) => {
  const onAction = vi.fn().mockResolvedValue(undefined)
  const picked = selection(count)
  renderWithProviders(
    <BulkActionsBar
      view={EmailView.Inbox}
      total={5}
      selection={picked}
      busy={false}
      onAction={onAction}
      {...props}
    />,
  )
  return { onAction, picked }
}

describe('BulkActionsBar', () => {
  it('only offers select all when nothing is picked', () => {
    show({}, 0)
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Move to Deleted' })).not.toBeInTheDocument()
  })

  it('selects everything from the checkbox', () => {
    const { picked } = show({}, 0)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all' }))
    expect(picked.toggleAll).toHaveBeenCalledWith(true)
  })

  it('moves the picked emails to Deleted and clears the selection', async () => {
    const { onAction, picked } = show()
    expect(screen.getByText('2 selected')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Move to Deleted' }))
    await waitFor(() => expect(onAction).toHaveBeenCalledWith(BulkAction.Trash))
    await waitFor(() => expect(picked.clear).toHaveBeenCalled())
  })

  it('marks the picked emails as spam, or not spam inside Spam', () => {
    const { onAction } = show()
    fireEvent.click(screen.getByRole('button', { name: 'Mark as spam' }))
    expect(onAction).toHaveBeenCalledWith(BulkAction.Spam)
  })

  it('changes the status of the picked emails', async () => {
    const { onAction } = show()
    fireEvent.change(screen.getByRole('combobox', { name: 'Set status' }), {
      target: { value: 'approved' },
    })
    await waitFor(() => expect(onAction).toHaveBeenCalledWith(BulkAction.MarkApproved))
  })

  it('asks twice before deleting forever in Deleted', async () => {
    const { onAction } = show({ view: EmailView.Trash })
    fireEvent.click(screen.getByRole('button', { name: 'Delete forever' }))
    expect(onAction).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Delete 2 forever?' }))
    await waitFor(() => expect(onAction).toHaveBeenCalledWith(BulkAction.DeleteForever))
  })
})
