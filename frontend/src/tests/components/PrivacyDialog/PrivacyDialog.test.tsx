import { fireEvent, render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'
import { PrivacySection } from '@app-types/privacy.types'

import { PrivacyDialog } from '@components/PrivacyDialog/PrivacyDialog'

describe('PrivacyDialog', () => {
  it('shows every section of the notice and the contact address', () => {
    render(
      <I18nProvider>
        <PrivacyDialog open onClose={vi.fn()} />
      </I18nProvider>,
    )
    expect(screen.getByRole('dialog', { name: 'Privacy policy and notice' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(
      Object.values(PrivacySection).length,
    )
    expect(screen.getByText(/magas\.sergio@gmail\.com/)).toBeInTheDocument()
  })

  it('closes with the close button', () => {
    const onClose = vi.fn()
    render(
      <I18nProvider>
        <PrivacyDialog open onClose={onClose} />
      </I18nProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
