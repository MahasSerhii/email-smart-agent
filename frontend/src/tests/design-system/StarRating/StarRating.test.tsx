import { fireEvent, render, screen } from '@testing-library/react'

import { StarRating } from '@design-system/StarRating/StarRating'

const renderRating = (value: number, onChange = vi.fn()) => {
  render(
    <StarRating value={value} onChange={onChange} label="Rating" starLabel={(n) => `${n} of 5`} />,
  )
  return onChange
}

describe('StarRating', () => {
  it('reports the chosen number of stars', () => {
    const onChange = renderRating(0)
    fireEvent.click(screen.getByRole('radio', { name: '4 of 5' }))
    expect(onChange).toHaveBeenCalledWith(4)
  })

  it('marks the chosen star and clears the rating when it is pressed again', () => {
    const onChange = renderRating(3)
    expect(screen.getByRole('radio', { name: '3 of 5' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: '2 of 5' })).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(screen.getByRole('radio', { name: '3 of 5' }))
    expect(onChange).toHaveBeenCalledWith(0)
  })
})
