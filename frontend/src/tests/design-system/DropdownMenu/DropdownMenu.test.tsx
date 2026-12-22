import { fireEvent, render, screen } from '@testing-library/react'

import { DropdownMenu } from '@design-system/DropdownMenu/DropdownMenu'

const OPTIONS = [
  { value: 'en', label: 'English', badge: 'EN' },
  { value: 'cs', label: 'Čeština', badge: 'CS' },
]

const renderMenu = (onChange = vi.fn()) => {
  render(<DropdownMenu label="Language" value="en" options={OPTIONS} onChange={onChange} />)
  return onChange
}

describe('DropdownMenu', () => {
  it('shows the badge of the selected option and opens on click', () => {
    renderMenu()
    const trigger = screen.getByRole('button', { name: /Language/i })
    expect(trigger.textContent).toBe('EN')
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(trigger)
    expect(screen.getByRole('menu')).toBeTruthy()
    expect(
      screen.getByRole('menuitemradio', { name: /English/ }).getAttribute('aria-checked'),
    ).toBe('true')
  })

  it('reports the chosen option and closes', () => {
    const onChange = renderMenu()
    fireEvent.click(screen.getByRole('button', { name: /Language/i }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Čeština/ }))
    expect(onChange).toHaveBeenCalledWith('cs')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('does not report the current option again', () => {
    const onChange = renderMenu()
    fireEvent.click(screen.getByRole('button', { name: /Language/i }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /English/ }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('closes on Escape and on an outside click', () => {
    renderMenu()
    const trigger = screen.getByRole('button', { name: /Language/i })
    fireEvent.click(trigger)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
