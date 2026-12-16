'use client'

import { useCallback, useMemo, type ChangeEvent } from 'react'

import { Select, Show } from '@design-system'

import { useI18n } from '@contexts/I18nContext'

export type ModelSelectProps = {
  id?: string
  label: string
  value: string
  available: string[]
  allowEmpty?: boolean
  disabled?: boolean
  onChange: (value: string) => void
}

export const ModelSelect = ({
  id,
  label,
  value,
  available,
  allowEmpty = false,
  disabled = false,
  onChange,
}: ModelSelectProps) => {
  const { t } = useI18n()
  const names = useMemo(
    () => (value === '' || available.includes(value) ? available : [value, ...available]),
    [available, value],
  )
  const change = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => onChange(event.target.value),
    [onChange],
  )
  return (
    <Select id={id} aria-label={label} value={value} disabled={disabled} onChange={change}>
      <Show when={allowEmpty}>
        <option value="">{t('models.sameAsChat')}</option>
      </Show>
      {names.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </Select>
  )
}
