import { act, fireEvent, render, screen } from '@testing-library/react'

import { Button } from '@design-system/Button/Button'
import { ButtonSize } from '@design-system/Button/Button.types'

describe('Button', () => {
  it('shows its label as a tooltip when it has no visible text', () => {
    render(<Button aria-label="Delete the item" />)
    expect(screen.getByRole('button')).toHaveAttribute('title', 'Delete the item')
  })

  it('keeps an explicit tooltip', () => {
    render(<Button aria-label="Delete" title="Delete the item for good" />)
    expect(screen.getByRole('button')).toHaveAttribute('title', 'Delete the item for good')
  })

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

describe('Button loading in icon sizes', () => {
  it('shows only the spinner instead of the icon', () => {
    render(
      <Button loading size={ButtonSize.IconRound} aria-label="Go">
        <span>icon</span>
      </Button>,
    )
    expect(screen.queryByText('icon')).not.toBeInTheDocument()
  })

  it('keeps the label next to the spinner in text sizes', () => {
    render(<Button loading>Go</Button>)
    expect(screen.getByText('Go')).toBeInTheDocument()
  })
})
