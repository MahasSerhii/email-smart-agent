'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import { Button, ButtonVariant, Checkbox, FormField, Input, Select } from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import {
  ADVANCED_GRID,
  ADVANCED_PANEL,
  INLINE_INPUT,
  INLINE_SELECT,
} from '@design-system/styles/manage.styles'

import { EmailView } from '@constants/api.enums'
import { VIEW_LABELS } from '@constants/email.constants'
import {
  DATE_WITHIN_LABELS,
  DateWithin,
  SIZE_OPERATOR_LABELS,
  SIZE_UNIT_LABELS,
  SizeOperator,
  SizeUnit,
} from '@constants/filters.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailQuery } from '@requests/emails.requests'
import { DEFAULT_FILTERS, type EmailFilters } from '@utils/email-filters'

const VIEWS = Object.values(EmailView)
const OPERATORS = Object.values(SizeOperator)
const UNITS = Object.values(SizeUnit)
const WITHIN = Object.values(DateWithin)
const TEXT_MAX = 100

export type AdvancedSearchProps = {
  query: EmailQuery
  onApply: (patch: Partial<EmailQuery>) => void
}

export const AdvancedSearch = ({ query, onApply }: AdvancedSearchProps) => {
  const { t } = useI18n()
  const [draft, setDraft] = useState<EmailFilters>(query.filters)
  const [view, setView] = useState(query.view)

  const text = useCallback(
    (key: 'sender' | 'subject' | 'hasWords' | 'notWords' | 'sizeValue' | 'date') =>
      (event: ChangeEvent<HTMLInputElement>) =>
        setDraft((current) => ({ ...current, [key]: event.target.value })),
    [],
  )
  const changeOperator = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = OPERATORS.find((value) => value === event.target.value)
    if (next) setDraft((current) => ({ ...current, sizeOperator: next }))
  }, [])
  const changeUnit = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = UNITS.find((value) => value === event.target.value)
    if (next) setDraft((current) => ({ ...current, sizeUnit: next }))
  }, [])
  const changeWithin = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = WITHIN.find((value) => value === event.target.value)
    if (next) setDraft((current) => ({ ...current, dateWithin: next }))
  }, [])
  const changeView = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = VIEWS.find((value) => value === event.target.value)
    if (next) setView(next)
  }, [])
  const changeAttachment = useCallback(
    (checked: boolean) => setDraft((current) => ({ ...current, hasAttachment: checked })),
    [],
  )
  const apply = useCallback(() => onApply({ filters: draft, view }), [onApply, draft, view])
  const clear = useCallback(() => {
    setDraft(DEFAULT_FILTERS)
    onApply({ filters: DEFAULT_FILTERS })
  }, [onApply])

  return (
    <div className={ADVANCED_PANEL} role="search" aria-label={t('filters.title')}>
      <div className={ADVANCED_GRID}>
        <FormField id="filter-from" label={t('filters.from')}>
          <Input
            id="filter-from"
            value={draft.sender}
            maxLength={TEXT_MAX}
            onChange={text('sender')}
          />
        </FormField>
        <FormField id="filter-subject" label={t('filters.subject')}>
          <Input
            id="filter-subject"
            value={draft.subject}
            maxLength={TEXT_MAX}
            onChange={text('subject')}
          />
        </FormField>
        <FormField id="filter-has" label={t('filters.has')}>
          <Input
            id="filter-has"
            value={draft.hasWords}
            maxLength={TEXT_MAX}
            onChange={text('hasWords')}
          />
        </FormField>
        <FormField id="filter-without" label={t('filters.without')}>
          <Input
            id="filter-without"
            value={draft.notWords}
            maxLength={TEXT_MAX}
            onChange={text('notWords')}
          />
        </FormField>
        <FormField id="filter-size" label={t('filters.size')}>
          <div className="flex gap-2">
            <Select
              wrapperClassName={INLINE_SELECT}
              aria-label={t('filters.size')}
              value={draft.sizeOperator}
              onChange={changeOperator}
            >
              {OPERATORS.map((value) => (
                <option key={value} value={value}>
                  {t(SIZE_OPERATOR_LABELS[value])}
                </option>
              ))}
            </Select>
            <Input
              id="filter-size"
              className={INLINE_INPUT}
              type="number"
              min={0}
              value={draft.sizeValue}
              onChange={text('sizeValue')}
            />
            <Select
              wrapperClassName={INLINE_SELECT}
              aria-label={t('filters.mb')}
              value={draft.sizeUnit}
              onChange={changeUnit}
            >
              {UNITS.map((value) => (
                <option key={value} value={value}>
                  {t(SIZE_UNIT_LABELS[value])}
                </option>
              ))}
            </Select>
          </div>
        </FormField>
        <FormField id="filter-date" label={t('filters.date')}>
          <div className="flex gap-2">
            <Select aria-label={t('filters.date')} value={draft.dateWithin} onChange={changeWithin}>
              {WITHIN.map((value) => (
                <option key={value} value={value}>
                  {t(DATE_WITHIN_LABELS[value])}
                </option>
              ))}
            </Select>
            <Input
              id="filter-date"
              className={INLINE_INPUT}
              type="date"
              aria-label={t('filters.dateAt')}
              value={draft.date}
              onChange={text('date')}
            />
          </div>
        </FormField>
        <FormField id="filter-in" label={t('filters.searchIn')}>
          <Select id="filter-in" value={view} onChange={changeView}>
            {VIEWS.map((value) => (
              <option key={value} value={value}>
                {t(VIEW_LABELS[value])}
              </option>
            ))}
          </Select>
        </FormField>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={draft.hasAttachment}
              label={t('filters.attachment')}
              onChange={changeAttachment}
            />
            {t('filters.attachment')}
          </label>
        </div>
      </div>
      <div className={ACTION_ROW}>
        <Button onClick={apply}>{t('filters.apply')}</Button>
        <Button variant={ButtonVariant.Ghost} onClick={clear}>
          {t('filters.clear')}
        </Button>
      </div>
    </div>
  )
}
