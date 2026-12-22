import { fireEvent, screen, waitFor } from '@testing-library/react'

import { DraftEditor } from '@components/ReviewPanel/DraftEditor'

import { DRAFT } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const setup = (overrides: Partial<Parameters<typeof DraftEditor>[0]> = {}) => {
  const onApprove = vi.fn().mockResolvedValue(undefined)
  const onSave = vi.fn().mockResolvedValue(undefined)
  const onReject = vi.fn().mockResolvedValue(undefined)
  const onRegenerate = vi.fn().mockResolvedValue(undefined)
  renderWithProviders(
    <DraftEditor
      draft={DRAFT}
      maxLength={8000}
      onApprove={onApprove}
      onSave={onSave}
      onReject={onReject}
      onRegenerate={onRegenerate}
      isRegenerating={false}
      {...overrides}
    />,
  )
  return { onApprove, onSave, onReject, onRegenerate, field: screen.getByRole('textbox') }
}

describe('DraftEditor', () => {
  it('asks for a new reply when Regenerate reply is pressed', () => {
    const { onRegenerate } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate reply' }))
    expect(onRegenerate).toHaveBeenCalledTimes(1)
  })

  it('approves the untouched draft without sending a body', async () => {
    const { onApprove } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(onApprove).toHaveBeenCalledWith(null))
  })

  it('approves with the edited text and says so on the button', async () => {
    const { onApprove, field } = setup()
    fireEvent.change(field, { target: { value: 'Your order is on its way.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Approve with my edits' }))
    await waitFor(() => expect(onApprove).toHaveBeenCalledWith('Your order is on its way.'))
  })

  it('restores the original text', () => {
    const { field } = setup()
    fireEvent.change(field, { target: { value: 'changed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Restore the original' }))
    expect(field).toHaveValue(DRAFT.body)
  })

  it('cannot approve an empty draft', () => {
    const { field } = setup()
    fireEvent.change(field, { target: { value: '   ' } })
    expect(screen.getByRole('button', { name: 'Approve with my edits' })).toBeDisabled()
  })

  it('rejects the draft and blocks a double click', async () => {
    let finish: () => void = () => undefined
    const onReject = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    setup({ onReject })
    const reject = screen.getByRole('button', { name: 'Reject' })
    fireEvent.click(reject)
    fireEvent.click(reject)
    expect(onReject).toHaveBeenCalledTimes(1)
    finish()
  })

  it('saves an edit on its own after a pause and says so', async () => {
    const { onSave, field } = setup()
    fireEvent.change(field, { target: { value: 'Your order has shipped. Thank you!' } })
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('Your order has shipped. Thank you!'), {
      timeout: 4000,
    })
    expect(await screen.findByText('Edit saved')).toBeInTheDocument()
  })
})
