'use client'

import { useCallback, useMemo } from 'react'

import { CARD_FIT, Card, Pagination, Show } from '@design-system'

import { BulkActionsBar } from '@components/BulkActionsBar/BulkActionsBar'
import { EmailList } from '@components/EmailList/EmailList'
import { EmptyInbox } from '@components/EmptyInbox/EmptyInbox'
import { FetchEmailsPanel } from '@components/FetchEmailsPanel/FetchEmailsPanel'
import { InboxToolbar } from '@components/InboxToolbar/InboxToolbar'
import { type BadgeKey, EmailView } from '@constants/api.enums'
import type { BulkAction } from '@constants/bulk.constants'
import { PAGE_SIZE } from '@constants/app.constants'
import { VIEW_LABELS } from '@constants/email.constants'
import { STATUS_LABELS } from '@constants/sidebar.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView, MailboxView, OverviewView } from '@generated/openapi'
import { useEmailSelection } from '@hooks/useEmailSelection'
import type { useInboxActions } from '@hooks/useInboxActions'
import { usePagination } from '@hooks/usePagination'
import type { EmailQuery } from '@requests/emails.requests'

export type InboxCardProps = {
  emails: EmailSummary[]
  actions: ReturnType<typeof useInboxActions>
  query: EmailQuery
  overview: OverviewView | null
  labels: LabelView[]
  hiddenBadges: ReadonlySet<BadgeKey>
  onQueryChange: (patch: Partial<EmailQuery>) => void
  fetchMailbox: MailboxView | null
  onSelect: (id: string) => void
  onFetched: () => Promise<void>
}

export const InboxCard = ({
  emails,
  actions,
  query,
  overview,
  labels,
  hiddenBadges,
  onQueryChange,
  fetchMailbox,
  onSelect,
  onFetched,
}: InboxCardProps) => {
  const { t } = useI18n()
  const pageKey = useMemo(() => JSON.stringify(query), [query])
  const paging = usePagination(emails.length, PAGE_SIZE, pageKey)
  const pageEmails = useMemo(
    () => emails.slice(paging.start, paging.end),
    [emails, paging.start, paging.end],
  )
  const ids = useMemo(() => pageEmails.map((email) => email.id), [pageEmails])
  const selection = useEmailSelection(ids)
  const { run: runBulk } = actions.bulk
  const { selected } = selection
  const bulkSelected = useCallback(
    (action: BulkAction) => runBulk([...selected], action),
    [runBulk, selected],
  )
  const isPlainInbox =
    (query.view === EmailView.Inbox || query.view === EmailView.All) &&
    !query.search &&
    query.labelId === null &&
    query.status === null
  const hasAnyEmail = (overview?.total ?? 0) + (overview?.spam ?? 0) + (overview?.trashed ?? 0) > 0
  const isEmptyStart = !hasAnyEmail && emails.length === 0 && isPlainInbox && overview !== null
  const offerFetch =
    fetchMailbox !== null &&
    overview !== null &&
    !hasAnyEmail &&
    emails.length === 0 &&
    isPlainInbox
  const pager = (
    <Show when={paging.pageCount > 1}>
      <Pagination
        rangeLabel={t('pagination.range', {
          from: paging.start + 1,
          to: paging.end,
          total: emails.length,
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
    <Card
      title={t(query.status ? STATUS_LABELS[query.status] : VIEW_LABELS[query.view])}
      className={CARD_FIT}
      actions={pager}
      count={emails.length}
    >
      <InboxToolbar
        query={query}
        overview={overview}
        emptyingTrash={actions.emptyTrash.isPending}
        onChange={onQueryChange}
        onEmptyTrash={actions.emptyTrash.run}
      />
      <Show when={emails.length > 0}>
        <BulkActionsBar
          view={query.view}
          total={pageEmails.length}
          selection={selection}
          busy={actions.bulk.isPending}
          onAction={bulkSelected}
        />
      </Show>
      <Show
        when={offerFetch ? fetchMailbox : null}
        fallback={
          isEmptyStart ? null : (
            <EmailList
              emails={pageEmails}
              view={query.view}
              labels={labels}
              hiddenBadges={hiddenBadges}
              selected={selection.selected}
              onToggle={selection.toggle}
              onSelect={onSelect}
              onRemove={actions.remove.run}
              onTrash={actions.trash.run}
              onRestore={actions.restore.run}
              onFlag={actions.flag.run}
            />
          )
        }
      >
        {(mailbox) => <FetchEmailsPanel mailbox={mailbox} onChanged={onFetched} />}
      </Show>
      <Show when={isEmptyStart}>
        <EmptyInbox isLoading={actions.loadDemo.isPending} onLoadDemo={actions.loadDemo.run} />
      </Show>
    </Card>
  )
}
