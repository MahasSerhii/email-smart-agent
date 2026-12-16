import { fireEvent, screen, waitFor } from '@testing-library/react'

import { ForwardComposer } from '@components/ReviewPanel/ForwardComposer'

import { DETAIL } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const setup = (isPending = false, sendingEnabled = false) => {
  const onSend = vi.fn().mockResolvedValue(undefined)
  const onClose = vi.fn()
  renderWithProviders(
    <ForwardComposer
      email={DETAIL.email}
      isPending={isPending}
      sendingEnabled={sendingEnabled}
      onSend={onSend}
      onClose={onClose}
    />,
  )
  return { onSend, onClose }
}

const SAVE = { name: 'Save to outbox' }

describe('ForwardComposer', () => {
  it('offers Send instead of Save to outbox when sending is on', () => {
    setup(false, true)
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save to outbox' })).not.toBeInTheDocument()
  })

  it('starts with the subject and the quoted message filled in', () => {
    setup()
    expect(screen.getByLabelText('Subject')).toHaveValue(`Fwd: ${DETAIL.email.subject}`)
    const body = screen.getByLabelText('Message') as HTMLTextAreaElement
    expect(body.value).toContain('---------- Forwarded message ----------')
    expect(body.value).toContain(DETAIL.email.body)
  })

  it('keeps the button off until the address is valid', () => {
    setup()
    expect(screen.getByRole('button', SAVE)).toBeDisabled()
    fireEvent.change(screen.getByLabelText('To'), { target: { value: 'boss@example.com' } })
    expect(screen.getByRole('button', SAVE)).toBeEnabled()
  })

  it('sends the edited subject and body once', async () => {
    const { onSend } = setup()
    fireEvent.change(screen.getByLabelText('To'), { target: { value: ' boss@example.com ' } })
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Fwd: Look' } })
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Please look' } })
    fireEvent.click(screen.getByRole('button', SAVE))
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(1))
    expect(onSend).toHaveBeenCalledWith({
      toAddress: 'boss@example.com',
      subject: 'Fwd: Look',
      body: 'Please look',
    })
  })

  it('discards without sending', () => {
    const { onSend, onClose } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onSend).not.toHaveBeenCalled()
  })
})
