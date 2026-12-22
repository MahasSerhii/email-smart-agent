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

  it('filters the steps by what is typed in the search bar', () => {
    show()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search the guide' }), {
      target: { value: 'holding reply' },
    })
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1)
    expect(screen.getByText('Give the agent your data', { selector: 'h3' })).toBeInTheDocument()
    expect(screen.queryByText('Connect your Gmail (optional)')).not.toBeInTheDocument()
  })

  it('says when nothing matches the search', () => {
    show()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search the guide' }), {
      target: { value: 'zzzzqq' },
    })
    expect(screen.getByText('Nothing in the guide matches your search.')).toBeInTheDocument()
  })

  it('closes with the Got it button', () => {
    const onClose = show()
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
