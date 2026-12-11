import { fireEvent, render, screen } from '@testing-library/react'

import { GuideDialog } from '@components/GuideDialog/GuideDialog'
import { I18nProvider } from '@contexts/I18nContext'
import { GUIDE_STEPS } from '@app-types/guide.types'
import { GMAIL_ENV_LINES } from '@constants/guide.constants'

const show = (onClose = vi.fn()) => {
  render(
    <I18nProvider>
      <GuideDialog open onClose={onClose} />
    </I18nProvider>,
  )
  return onClose
}

describe('GuideDialog', () => {
  it('lists every step and the Gmail instructions with the .env lines', () => {
    show()
    expect(screen.getByRole('dialog', { name: 'Welcome to the email reply agent' })).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(GUIDE_STEPS.length)
    expect(screen.getByText('Connect your Gmail (optional)')).toBeInTheDocument()
    GMAIL_ENV_LINES.forEach((line) =>
      expect(screen.getByText(new RegExp(line.split('=')[0] ?? ''))).toBeInTheDocument(),
    )
  })

  it('closes with the Got it button', () => {
    const onClose = show()
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
