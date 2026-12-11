import { act, fireEvent, render, screen } from '@testing-library/react'

import { Button } from '@design-system/Button/Button'

describe('Button', () => {
  it('ignores clicks while the previous async call is running', async () => {
    let release: () => void = () => undefined
    const onClick = vi.fn(() => new Promise<void>((resolve) => (release = resolve)))
    render(<Button onClick={onClick}>Go</Button>)
    const button = screen.getByRole('button')

    fireEvent.click(button)
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(button).toBeDisabled()

    await act(async () => release())
    expect(button).not.toBeDisabled()
  })

  it('is disabled and busy while loading', () => {
    render(<Button loading>Go</Button>)
    expect(screen.getByRole('button')).toBeDisabled()
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true')
  })

  it('defaults to type button', () => {
    render(<Button>Go</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })

  it('does not lock or show busy for synchronous handlers', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Go</Button>)
    const button = screen.getByRole('button')
    fireEvent.click(button)
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(button).toHaveAttribute('aria-busy', 'false')
  })
})
