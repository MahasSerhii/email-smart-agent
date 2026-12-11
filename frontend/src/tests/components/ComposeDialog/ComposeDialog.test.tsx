import { fireEvent, screen } from '@testing-library/react'

import { ComposeDialog, type ComposeDialogProps } from '@components/ComposeDialog/ComposeDialog'

import { INSTRUCTIONS, MAILBOXES, META, TONES } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

type ComposeActions = ComposeDialogProps['actions']

const actions = () => {
  const action = () => ({ run: vi.fn(), isPending: false, error: null, clearError: vi.fn() })
  return { submit: action(), upload: action(), demo: action() } as unknown as ComposeActions
}

const show = (open: boolean, onClose = vi.fn()) => {
  renderWithProviders(
    <ComposeDialog
      open={open}
      onClose={onClose}
      meta={META}
      actions={actions()}
      mailboxes={MAILBOXES}
      tones={TONES}
      instructions={INSTRUCTIONS}
    />,
  )
  return onClose
}

describe('ComposeDialog', () => {
  it('shows the new email form only when open', () => {
    show(false)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes with the close button', () => {
    const onClose = show(true)
    expect(screen.getByRole('dialog', { name: 'Write a new email' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
