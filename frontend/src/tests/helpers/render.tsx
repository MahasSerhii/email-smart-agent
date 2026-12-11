import type { ReactElement } from 'react'

import { render } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'
import { ToastProvider } from '@contexts/ToastContext'

export const renderWithProviders = (ui: ReactElement) =>
  render(
    <I18nProvider>
      <ToastProvider>{ui}</ToastProvider>
    </I18nProvider>,
  )
