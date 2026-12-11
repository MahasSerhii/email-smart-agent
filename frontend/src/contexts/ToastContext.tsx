'use client'

import type { ReactNode } from 'react'

import { ToastProvider as SharedToastProvider } from '@design-system'

import { useI18n } from './I18nContext'

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const { t } = useI18n()
  return <SharedToastProvider closeLabel={t('toast.close')}>{children}</SharedToastProvider>
}
