'use client'

import { useCallback, type ChangeEvent } from 'react'

import { Select } from '@design-system'

import { STATUS_ITEMS } from '@constants/sidebar.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'

export type StatusSelectProps = {
  email: EmailSummary
  actions: ReturnType<typeof useInboxActions>
}

export const StatusSelect = ({ email, actions }: StatusSelectProps) => {
  const { t } = useI18n()
  const { flag } = actions
  const change = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const item = STATUS_ITEMS.find((entry) => entry.status === event.target.value)
      if (item) void flag.run(email.id, { status: item.status })
    },
    [flag, email.id],
  )
  return (
    <Select
      aria-label={t('thread.status')}
      className="w-auto"
      value={email.status ?? ''}
      disabled={flag.isPending}
      onChange={change}
    >
      <option value="" disabled>
        {t('thread.status')}
      </option>
      {STATUS_ITEMS.map((item) => (
        <option key={item.status} value={item.status}>
          {t(item.label)}
        </option>
      ))}
    </Select>
  )
}
