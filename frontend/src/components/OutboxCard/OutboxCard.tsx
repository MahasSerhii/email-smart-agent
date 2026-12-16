'use client'

import { useCallback, useMemo, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  CARD_FIT,
  Card,
  ChevronDownIcon,
  Input,
  Pagination,
  SCROLL_LIST,
  Show,
  TEXT_MUTED,
} from '@design-system'
import { MIN_WIDTH_ZERO } from '@design-system/styles/app.styles'
import { EMPTY_STATE, LIST_RESET, inboxItemVariants } from '@design-system/styles/email.styles'
import { BETWEEN_START } from '@design-system/styles/layout.styles'
import { TOOLBAR, TOOLBAR_GROW } from '@design-system/styles/manage.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { OutboxStatusBadge } from '@components/OutboxStatusBadge/OutboxStatusBadge'
import { ReplyBadge } from '@components/ReplyBadge/ReplyBadge'
import { SortOrder } from '@constants/api.enums'
import { OUTBOX_PREVIEW_LENGTH, PAGE_SIZE } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { OutboxItem } from '@generated/openapi'
import { useOutbox } from '@hooks/useOutbox'
import { usePagination } from '@hooks/usePagination'
import { formatDateTime, truncate } from '@utils/email-format'

const matches = (item: OutboxItem, needle: string): boolean =>
  `${item.subject} ${item.toAddress} ${item.body}`.toLowerCase().includes(needle)

export const OutboxCard = () => {
  const { t, locale } = useI18n()
  const { items, loading, error, refresh } = useOutbox(true)
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState(SortOrder.Desc)
  const changeSearch = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setSearch(event.target.value),
    [],
  )
  const toggleOrder = useCallback(
    () => setOrder((current) => (current === SortOrder.Desc ? SortOrder.Asc : SortOrder.Desc)),
    [],
  )
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    const found = needle === '' ? items : items.filter((item) => matches(item, needle))
    const sorted = [...found].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return order === SortOrder.Desc ? sorted.reverse() : sorted
  }, [items, search, order])

  const paging = usePagination(visible.length, PAGE_SIZE, `${search}|${order}`)
  const pageItems = useMemo(
    () => visible.slice(paging.start, paging.end),
    [visible, paging.start, paging.end],
  )

  const pager = (
    <Show when={paging.pageCount > 1}>
      <Pagination
        rangeLabel={t('pagination.range', {
          from: paging.start + 1,
          to: paging.end,
          total: visible.length,
        })}
        previousLabel={t('pagination.previous')}
        nextLabel={t('pagination.next')}
        hasPrevious={paging.hasPrevious}
        hasNext={paging.hasNext}
        onPrevious={paging.previous}
        onNext={paging.next}
      />
    </Show>
  )

  return (
    <Card title={t('outbox.title')} className={CARD_FIT} actions={pager} count={visible.length}>
      <div className={TOOLBAR}>
        <Input
          type="search"
          className={TOOLBAR_GROW}
          value={search}
          aria-label={t('outbox.search')}
          placeholder={t('outbox.search')}
          maxLength={100}
          onChange={changeSearch}
        />
        <Button
          variant={ButtonVariant.Outline}
          size={ButtonSize.IconRound}
          aria-label={t(order === SortOrder.Desc ? 'toolbar.descending' : 'toolbar.ascending')}
          onClick={toggleOrder}
        >
          <ChevronDownIcon
            className={`size-4 transition-transform ${order === SortOrder.Asc ? 'rotate-180' : ''}`}
          />
        </Button>
      </div>
      <ErrorNotice error={error} />
      <div className={SCROLL_LIST}>
        <Show
          when={visible.length > 0}
          fallback={
            <p className={EMPTY_STATE}>
              {loading && items.length === 0 ? t('outbox.loading') : t('outbox.empty')}
            </p>
          }
        >
          <ul aria-label={t('outbox.title')} className={LIST_RESET}>
            {pageItems.map((item) => (
              <li key={item.id} className={BETWEEN_START}>
                <div className={`${inboxItemVariants()} ${MIN_WIDTH_ZERO} flex-1`}>
                  <span className="truncate font-medium">{item.subject}</span>
                  <span className={`${TEXT_MUTED} truncate`}>
                    {t('outbox.to', { address: item.toAddress })} ·{' '}
                    {formatDateTime(item.createdAt, locale)}
                  </span>
                  <span className={`${TEXT_MUTED} truncate`}>
                    {truncate(item.body, OUTBOX_PREVIEW_LENGTH)}
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <ReplyBadge origin={item.origin} />
                    <OutboxStatusBadge item={item} onStopped={refresh} />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Show>
      </div>
    </Card>
  )
}
