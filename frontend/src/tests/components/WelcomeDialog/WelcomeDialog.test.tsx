import { fireEvent, screen } from '@testing-library/react'

import { WelcomeDialog } from '@components/WelcomeDialog/WelcomeDialog'

import { renderWithProviders } from '../../helpers/render'

const setup = (open = true) => {
  const onLoadDemo = vi.fn().mockResolvedValue(undefined)
  const onStartEmpty = vi.fn()
  renderWithProviders(
    <WelcomeDialog
      open={open}
      isLoading={false}
      error={null}
      onLoadDemo={onLoadDemo}
      onStartEmpty={onStartEmpty}
    />,
  )
  return { onLoadDemo, onStartEmpty }
}

describe('WelcomeDialog', () => {
  it('offers the two ways to start', () => {
    setup()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Load demo data' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Start from scratch' })).toBeInTheDocument()
  })

  it('loads the demo data from the first card', () => {
    const { onLoadDemo } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Load demo data' }))
    expect(onLoadDemo).toHaveBeenCalledOnce()
  })

  it('starts empty from the second card and when closed', () => {
    const { onStartEmpty } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Start from scratch' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onStartEmpty).toHaveBeenCalledTimes(2)
  })

  it('renders nothing when closed', () => {
    setup(false)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
