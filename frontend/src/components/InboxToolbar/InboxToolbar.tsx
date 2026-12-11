'use client'

import { useCallback, useEffect, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  Input,
  Select,
  Show,
  TrashIcon,
  ChevronDownIcon,
} from '@design-system'
import { TOOLBAR, TOOLBAR_GROW, TAB_ROW } from '@design-system/styles/manage.styles'

import { EmailSort, EmailView, SortOrder } from '@constants/api.enums'
import { SEARCH_DEBOUNCE_MS } from '@constants/app.constants'
import { SORT_LABELS } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { OverviewView } from '@generated/openapi'
import { useDebouncedValue } from '@hooks/useDebouncedValue'
import type { EmailQuery } from '@requests/emails.requests'

export type InboxToolbarProps = {
  query: EmailQuery
  overview: OverviewView | null
  emptyingTrash: boolean
  onChange: (patch: Partial<EmailQuery>) => void
  onEmptyTrash: () => Promise<void>
}

const SORTS = Object.values(EmailSort)

export const InboxToolbar = ({
  query,
  overview,
  emptyingTrash,
  onChange,
  onEmptyTrash,
}: InboxToolbarProps) => {
  const { t } = useI18n()
  const [search, setSearch] = useState(query.search)
  const debounced = useDebouncedValue(search, SEARCH_DEBOUNCE_MS)

  useEffect(() => {
    if (debounced !== query.search) onChange({ search: debounced })
  }, [debounced, query.search, onChange])

  const changeSearch = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setSearch(event.target.value),
    [],
  )
  const changeSort = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => onChange({ sort: event.target.value as EmailSort }),
    [onChange],
  )
  const toggleOrder = useCallback(
    () => onChange({ order: query.order === SortOrder.Desc ? SortOrder.Asc : SortOrder.Desc }),
    [onChange, query.order],
  )
  return (
    <div className="flex flex-col gap-2">
      <Show when={query.view === EmailView.Trash && (overview?.trashed ?? 0) > 0}>
        <div className={TAB_ROW}>
          <Button
            size={ButtonSize.Sm}
            variant={ButtonVariant.Danger}
            loading={emptyingTrash}
            onClick={onEmptyTrash}
          >
            <TrashIcon className="size-4" />
            {t('toolbar.emptyTrash')}
          </Button>
        </div>
      </Show>
      <div className={TOOLBAR}>
        <Input
          type="search"
          className={TOOLBAR_GROW}
          value={search}
          aria-label={t('toolbar.search')}
          placeholder={t('toolbar.search')}
          maxLength={100}
          onChange={changeSearch}
        />
        <Select aria-label={t('toolbar.sort')} value={query.sort} onChange={changeSort}>
          {SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {t(SORT_LABELS[sort])}
            </option>
          ))}
        </Select>
        <Button
          variant={ButtonVariant.Outline}
          size={ButtonSize.IconRound}
          aria-label={t(
            query.order === SortOrder.Desc ? 'toolbar.descending' : 'toolbar.ascending',
          )}
          onClick={toggleOrder}
        >
          <ChevronDownIcon
            className={`size-4 transition-transform ${query.order === SortOrder.Asc ? 'rotate-180' : ''}`}
          />
        </Button>
      </div>
    </div>
  )
}
