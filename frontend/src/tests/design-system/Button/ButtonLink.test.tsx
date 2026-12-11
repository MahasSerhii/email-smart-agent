import { render, screen } from '@testing-library/react'

import { ButtonLink } from '@design-system/Button/ButtonLink'

describe('ButtonLink', () => {
  it('opens an external link in a new tab without leaking the opener', () => {
    render(
      <ButtonLink href="https://example.com/?open=book" external>
        Book
      </ButtonLink>,
    )
    const link = screen.getByRole('link', { name: 'Book' })
    expect(link).toHaveAttribute('href', 'https://example.com/?open=book')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('stays in the same tab by default', () => {
    render(<ButtonLink href="/x">Go</ButtonLink>)
    expect(screen.getByRole('link', { name: 'Go' })).not.toHaveAttribute('target')
  })
})
