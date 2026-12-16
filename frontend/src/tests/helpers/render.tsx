import type { ReactElement } from 'react'

import { fireEvent, render, screen, within } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'
import { MailActivityProvider } from '@contexts/MailActivityContext'
import { ToastProvider } from '@contexts/ToastContext'

export const renderWithProviders = (ui: ReactElement) =>
  render(
    <I18nProvider>
      <ToastProvider>
        <MailActivityProvider>{ui}</MailActivityProvider>
      </ToastProvider>
    </I18nProvider>,
  )

export const confirmDeletion = (): void => {
  fireEvent.click(
    within(screen.getAllByRole('dialog').at(-1) as HTMLElement).getByRole('button', {
      name: 'Delete',
    }),
  )
}
