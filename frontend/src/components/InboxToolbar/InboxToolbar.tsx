'use client'

import { useCallback, useEffect, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  CloseIcon,
  Input,
  Modal,
  ModalSize,
  cn,
  Select,
  Show,
  SlidersIcon,
  TrashIcon,
  ChevronDownIcon,
} from '@design-system'
import {
  SEARCH_BOX,
  SEARCH_BOX_ACTIONS,
  TOOLBAR,
  TOOLBAR_GROW,
  TAB_ROW,
} from '@design-system/styles/manage.styles'

import { AdvancedSearch } from '@components/AdvancedSearch/AdvancedSearch'
import { EmailSort, EmailView, SortOrder } from '@constants/api.enums'
import { SEARCH_DEBOUNCE_MS } from '@constants/app.constants'
import { DEFAULT_FILTERS, countActiveFilters } from '@utils/email-filters'
import { SORT_LABELS } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { OverviewView } from '@generated/openapi'
import { useDebouncedValue } from '@hooks/useDebouncedValue'
import { DEFAULT_EMAIL_QUERY, type EmailQuery } from '@requests/emails.requests'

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

  const [advancedOpen, setAdvancedOpen] = useState(false)
  const activeFilters = countActiveFilters(query.filters)
  const isRefined =
    activeFilters > 0 ||
    query.sort !== DEFAULT_EMAIL_QUERY.sort ||
    query.order !== DEFAULT_EMAIL_QUERY.order
  const resetRefinements = useCallback(
    () =>
      onChange({
        filters: DEFAULT_FILTERS,
        sort: DEFAULT_EMAIL_QUERY.sort,
        order: DEFAULT_EMAIL_QUERY.order,
      }),
    [onChange],
  )
  const openAdvanced = useCallback(() => setAdvancedOpen(true), [])
  const closeAdvanced = useCallback(() => setAdvancedOpen(false), [])
  const applyFilters = useCallback(
    (patch: Partial<EmailQuery>) => {
      onChange(patch)
      if (patch.filters) setAdvancedOpen(false)
    },
    [onChange],
  )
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
        <div className={cn(TOOLBAR_GROW, SEARCH_BOX)}>
          <Input
            type="search"
            className="pr-20"
            value={search}
            aria-label={t('toolbar.search')}
            placeholder={t('toolbar.search')}
            maxLength={100}
            onChange={changeSearch}
          />
          <div className={SEARCH_BOX_ACTIONS}>
            <Show when={isRefined}>
              <Button
                variant={ButtonVariant.Ghost}
                size={ButtonSize.IconRound}
                aria-label={t('filters.reset')}
                title={t('filters.reset')}
                onClick={resetRefinements}
              >
                <CloseIcon className="size-4" />
              </Button>
            </Show>
            <Button
              variant={activeFilters > 0 ? ButtonVariant.Primary : ButtonVariant.Ghost}
              size={ButtonSize.IconRound}
              aria-label={t('filters.toggle')}
              title={
                activeFilters > 0
                  ? t('filters.active', { count: activeFilters })
                  : t('filters.toggle')
              }
              aria-haspopup="dialog"
              onClick={openAdvanced}
            >
              <SlidersIcon className="size-4" />
            </Button>
          </div>
        </div>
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
      <Modal
        open={advancedOpen}
        title={t('filters.title')}
        closeLabel={t('filters.close')}
        size={ModalSize.Lg}
        onClose={closeAdvanced}
      >
        <AdvancedSearch query={query} onApply={applyFilters} />
      </Modal>
    </div>
  )
}
