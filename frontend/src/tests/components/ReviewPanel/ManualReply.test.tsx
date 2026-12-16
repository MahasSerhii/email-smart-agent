import { fireEvent, screen, waitFor } from '@testing-library/react'

import { ManualReply, type ManualReplyProps } from '@components/ReviewPanel/ManualReply'

import { renderWithProviders } from '../../helpers/render'

const show = (overrides: Partial<ManualReplyProps> = {}) => {
  const props: ManualReplyProps = {
    address: 'jitka@example.com',
    subject: 'Re: Order',
    meta: null,
    tones: [],
    instructions: [],
    isSending: false,
    onSend: vi.fn(() => Promise.resolve()),
    onGenerate: vi.fn(() => Promise.resolve()),
    onClose: vi.fn(),
    ...overrides,
  }
  renderWithProviders(<ManualReply {...props} />)
  return props
}

describe('ManualReply', () => {
  it('starts as a plain text area without the AI options', () => {
    show()
    expect(screen.getByLabelText('Your reply to jitka@example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Generate with AI' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Tone of the reply')).not.toBeInTheDocument()
  })

  it('cannot send an empty reply', () => {
    show()
    expect(screen.getByRole('button', { name: 'Save to outbox' })).toBeDisabled()
  })

  it('sends the typed text with the attached files', async () => {
    const { onSend } = show()
    fireEvent.change(screen.getByLabelText('Your reply to jitka@example.com'), {
      target: { value: 'It ships today.' },
    })
    const file = new File(['total 10'], 'invoice.txt', { type: 'text/plain' })
    fireEvent.change(screen.getByLabelText('Choose files'), { target: { files: [file] } })
    expect(await screen.findByText(/invoice.txt/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save to outbox' }))
    await waitFor(() =>
      expect(onSend).toHaveBeenCalledWith({
        toAddress: 'jitka@example.com',
        subject: 'Re: Order',
        body: 'It ships today.',
        files: [file],
      }),
    )
  })

  it('shows the AI options only after Generate with AI is pressed', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Generate with AI' }))
    expect(screen.getByLabelText('Tone of the reply')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Generate reply' })).toBeInTheDocument()
  })

  it('closes the reply options', () => {
    const { onClose } = show()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
