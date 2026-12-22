import { fireEvent, render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'

import { FeedbackModal } from '@components/FeedbackModal/FeedbackModal'

const setup = (overrides: Partial<Parameters<typeof FeedbackModal>[0]> = {}) => {
  const onSend = vi.fn()
  const onClose = vi.fn()
  render(
    <I18nProvider>
      <FeedbackModal open isSent={false} onSend={onSend} onClose={onClose} {...overrides} />
    </I18nProvider>,
  )
  return { onSend, onClose }
}

describe('FeedbackModal', () => {
  it('cannot be submitted empty, and sends the rating and comment together', () => {
    const { onSend } = setup()
    const submit = screen.getByRole('button', { name: 'Submit' })
    expect(submit).toBeDisabled()

    fireEvent.click(screen.getByRole('radio', { name: '4 of 5' }))
    fireEvent.change(screen.getByLabelText('Your comments and recommendations'), {
      target: { value: 'Fast answers' },
    })
    fireEvent.click(submit)

    expect(onSend).toHaveBeenCalledTimes(1)
    expect(onSend).toHaveBeenCalledWith({ rating: 4, comment: 'Fast answers' })
  })

  it('shows the privacy note and has a five-line comment box', () => {
    setup()
    expect(screen.getByText(/by email to the author only/)).toBeInTheDocument()
    expect(screen.getByLabelText('Your comments and recommendations')).toHaveAttribute('rows', '5')
  })

  it('"Show later" and the top-right button close it; the checkbox is passed along', () => {
    const { onClose } = setup()
    fireEvent.click(screen.getByLabelText('Never show me again'))
    fireEvent.click(screen.getByRole('button', { name: 'Show later' }))
    expect(onClose).toHaveBeenLastCalledWith(true)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenLastCalledWith(false)
  })

  it('says thanks after the feedback was sent', () => {
    setup({ isSent: true })
    expect(screen.getByText(/Thank you.*magas\.sergio@gmail\.com/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument()
  })
})
