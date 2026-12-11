import { render, screen } from '@testing-library/react'

import { TypingDots } from '@design-system/TypingDots/TypingDots'

describe('TypingDots', () => {
  it('is announced as a status with its label', () => {
    render(<TypingDots label="Answering" />)
    expect(screen.getByRole('status', { name: 'Answering' })).toBeInTheDocument()
  })
})
