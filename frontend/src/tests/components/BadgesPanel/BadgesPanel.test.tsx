import { fireEvent, screen } from '@testing-library/react'

import { BadgesPanel } from '@components/BadgesPanel/BadgesPanel'
import { BadgeKey } from '@constants/api.enums'
import type { useBadgeSettings } from '@hooks/useBadgeSettings'

import { renderWithProviders } from '../../helpers/render'

const show = (hidden: BadgeKey[] = []) => {
  const run = vi.fn().mockResolvedValue(undefined)
  const state = {
    hidden: new Set(hidden),
    error: null,
    isLoaded: true,
    isBusy: false,
    setVisible: { run, isPending: false },
  } as unknown as ReturnType<typeof useBadgeSettings>
  renderWithProviders(<BadgesPanel state={state} />)
  return { run }
}

describe('BadgesPanel', () => {
  it('lists every system badge with its description', () => {
    show()
    expect(screen.getByText('Order status')).toBeInTheDocument()
    expect(screen.getByText('Low urgency')).toBeInTheDocument()
    expect(screen.getByText('Pending')).toBeInTheDocument()
    expect(screen.getAllByRole('switch').length).toBeGreaterThanOrEqual(24)
    expect(screen.getByText(/asks where an order is/)).toBeInTheDocument()
  })

  it('hides a badge in the list when its switch is turned off', () => {
    const { run } = show()
    fireEvent.click(screen.getAllByRole('switch')[0] as HTMLElement)
    expect(run).toHaveBeenCalledWith(BadgeKey.CategoryOrderStatus, false)
  })

  it('shows hidden badges as switched off and can turn them on again', () => {
    const { run } = show([BadgeKey.UrgencyLow])
    const lowRow = screen.getByText('Low urgency').closest('li') as HTMLElement
    const toggle = lowRow.querySelector('[role="switch"]') as HTMLElement
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(toggle)
    expect(run).toHaveBeenCalledWith(BadgeKey.UrgencyLow, true)
  })
})
