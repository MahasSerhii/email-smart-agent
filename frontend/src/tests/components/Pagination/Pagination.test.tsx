import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Pagination } from '@design-system'

const show = (hasPrevious: boolean, hasNext: boolean) => {
  const onPrevious = vi.fn()
  const onNext = vi.fn()
  render(
    <Pagination
      rangeLabel="11-20 of 42"
      previousLabel="Previous page"
      nextLabel="Next page"
      hasPrevious={hasPrevious}
      hasNext={hasNext}
      onPrevious={onPrevious}
      onNext={onNext}
    />,
  )
  return { onPrevious, onNext }
}

describe('Pagination', () => {
  it('shows the range and calls the handlers', () => {
    const { onPrevious, onNext } = show(true, true)
    expect(screen.getByText('11-20 of 42')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onPrevious).toHaveBeenCalledOnce()
    expect(onNext).toHaveBeenCalledOnce()
  })

  it('disables the buttons at the ends', () => {
    show(false, false)
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })
})
