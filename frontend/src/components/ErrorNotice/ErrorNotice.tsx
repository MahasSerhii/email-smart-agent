'use client'

import { useEffect } from 'react'

import { AlertVariant, useToast } from '@design-system'

import { ERROR_REFERENCE } from '@design-system/styles/app.styles'
import { useI18n } from '@contexts/I18nContext'
import { errorMessageKey, errorReference } from '@requests/api-error'

export type ErrorNoticeProps = { error: Error | null }

export const ErrorNotice = ({ error }: ErrorNoticeProps) => {
  const { t } = useI18n()
  const toast = useToast()

  useEffect(() => {
    if (!error) return
    const message = t(errorMessageKey(error))
    const reference = t('error.reference', { reference: errorReference(error) })
    toast.show(
      <>
        <p>{message}</p>
        <p className={ERROR_REFERENCE}>{reference}</p>
      </>,
      { variant: AlertVariant.Danger, key: `${message}|${reference}` },
    )
  }, [error, t, toast])

  return null
}
