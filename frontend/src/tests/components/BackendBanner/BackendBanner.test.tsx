import { fireEvent, screen } from '@testing-library/react'

import { BackendBanner } from '@components/BackendBanner/BackendBanner'

import { renderWithProviders } from '../../helpers/render'

const backend = (isReachable: boolean, check = vi.fn().mockResolvedValue(undefined)) => ({
  isReachable,
  isChecking: false,
  check,
})

describe('BackendBanner', () => {
  it('stays hidden while the backend answers', () => {
    renderWithProviders(<BackendBanner backend={backend(true)} />)
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('shows a banner with Retry when the backend is unreachable', () => {
    const check = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(<BackendBanner backend={backend(false, check)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(check).toHaveBeenCalled()
  })
})
