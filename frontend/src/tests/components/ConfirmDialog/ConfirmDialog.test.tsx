import { fireEvent, screen } from '@testing-library/react'

import { ConfirmDialog } from '@components/ConfirmDialog/ConfirmDialog'

import { renderWithProviders } from '../../helpers/render'

const setup = (isPending = false, subject?: string) => {
  const onConfirm = vi.fn()
  const onClose = vi.fn()
  renderWithProviders(
    <ConfirmDialog
      open
      title="Move this?"
      message="It can be restored."
      subject={subject}
      confirmLabel="Move"
      isPending={isPending}
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  )
  return { onConfirm, onClose }
}

describe('ConfirmDialog', () => {
  it('shows the question and confirms on request', () => {
    const { onConfirm } = setup()
    expect(screen.getByText('It can be restored.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Move' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('names the item being removed', () => {
    setup(false, 'Invoice 42')
    expect(screen.getByText('Invoice 42')).toBeInTheDocument()
  })

  it('cancels without confirming', () => {
    const { onConfirm, onClose } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('blocks cancel while the action runs', () => {
    setup(true)
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })
})
