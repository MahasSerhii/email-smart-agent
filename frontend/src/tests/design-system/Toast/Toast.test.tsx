import { act, fireEvent, render, screen } from '@testing-library/react'

import { AlertVariant } from '@design-system/Alert/Alert'
import { TOAST_DURATION_MS, TOAST_ERROR_DURATION_MS } from '@design-system/styles'
import { ToastProvider, useToast } from '@design-system/Toast/Toast'

const Trigger = () => {
  const toast = useToast()
  return (
    <>
      <button type="button" onClick={() => toast.show('Saved')}>
        ok
      </button>
      <button
        type="button"
        onClick={() => toast.show('Broken', { variant: AlertVariant.Danger, key: 'e' })}
      >
        fail
      </button>
    </>
  )
}

const setup = () =>
  render(
    <ToastProvider closeLabel="Close">
      <Trigger />
    </ToastProvider>,
  )

describe('Toast', () => {
  it('removes a normal message after a while', () => {
    vi.useFakeTimers()
    setup()
    fireEvent.click(screen.getByText('ok'))
    expect(screen.getByText('Saved')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS + 10)
    })
    expect(screen.queryByText('Saved')).not.toBeInTheDocument()
    vi.useRealTimers()
  })

  it('keeps an error for 10 seconds, shows the same error once, and lets it be closed early', () => {
    vi.useFakeTimers()
    setup()
    fireEvent.click(screen.getByText('fail'))
    fireEvent.click(screen.getByText('fail'))
    act(() => {
      vi.advanceTimersByTime(TOAST_ERROR_DURATION_MS - 100)
    })
    expect(screen.getAllByText('Broken')).toHaveLength(1)
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.queryByText('Broken')).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('fail'))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByText('Broken')).not.toBeInTheDocument()
    vi.useRealTimers()
  })
})
