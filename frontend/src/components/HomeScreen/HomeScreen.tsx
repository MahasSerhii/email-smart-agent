'use client'

import { useCallback, useMemo, useState } from 'react'

import { PAGE_CONTAINER, Show, TWO_PANE_GRID } from '@design-system'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { ComposeDialog } from '@components/ComposeDialog/ComposeDialog'
import { OutboxCard } from '@components/OutboxCard/OutboxCard'
import { MailSidebar } from '@components/MailSidebar/MailSidebar'
import { SiteFooter } from '@components/SiteFooter/SiteFooter'
import { useBadgeSettings } from '@hooks/useBadgeSettings'
import { useDraftReview } from '@hooks/useDraftReview'
import { useEmailDetail } from '@hooks/useEmailDetail'
import { useEmailList } from '@hooks/useEmailList'
import { useInboxActions } from '@hooks/useInboxActions'
import { useLabels } from '@hooks/useLabels'
import { useModels } from '@hooks/useModels'
import { useSources } from '@hooks/useSources'
import { useScenarios } from '@hooks/useScenarios'
import { useMailboxes } from '@hooks/useMailboxes'
import { useMeta } from '@hooks/useMeta'
import { useOverview } from '@hooks/useOverview'
import { useTemplates } from '@hooks/useTemplates'
import { DEFAULT_EMAIL_QUERY, type EmailQuery } from '@requests/emails.requests'

import { HomeHeader } from './HomeHeader'
import { InboxCard } from './InboxCard'
import { ReviewCard } from './ReviewCard'

export const HomeScreen = () => {
  const { meta, error: metaError } = useMeta()
  const [query, setQuery] = useState<EmailQuery>(DEFAULT_EMAIL_QUERY)
  const list = useEmailList(query)
  const templates = useTemplates()
  const mailboxes = useMailboxes()
  const scenarios = useScenarios()
  const models = useModels()
  const sources = useSources()
  const labels = useLabels()
  const badges = useBadgeSettings()
  const { overview, error: overviewError } = useOverview(query.mailboxId, list.emails)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isOutboxOpen, setIsOutboxOpen] = useState(false)
  const openOutbox = useCallback(() => {
    setSelectedId(null)
    setIsOutboxOpen(true)
  }, [])
  const [isComposeOpen, setIsComposeOpen] = useState(false)
  const openCompose = useCallback(() => setIsComposeOpen(true), [])
  const closeCompose = useCallback(() => setIsComposeOpen(false), [])
  const detail = useEmailDetail(selectedId)
  const { refresh: refreshList } = list
  const { refresh: refreshDetail } = detail

  const changeQuery = useCallback(
    (patch: Partial<EmailQuery>) => setQuery((current) => ({ ...current, ...patch })),
    [],
  )
  const fetchMailbox = useMemo(() => {
    if (!list.isLoaded || !mailboxes.isLoaded) return null
    const connected = mailboxes.active.filter((mailbox) => mailbox.connection)
    if (query.mailboxId === null) return connected[0] ?? null
    return connected.find((mailbox) => mailbox.id === query.mailboxId) ?? null
  }, [list.isLoaded, mailboxes.isLoaded, mailboxes.active, query.mailboxId])
  const closeEmail = useCallback(() => setSelectedId(null), [])
  const showList = useCallback(
    (patch: Partial<EmailQuery>) => {
      setSelectedId(null)
      setIsOutboxOpen(false)
      changeQuery(patch)
    },
    [changeQuery],
  )
  const handleCreated = useCallback(
    async (emailIds: string[]) => {
      setQuery((current) => ({ ...current, view: DEFAULT_EMAIL_QUERY.view }))
      setIsComposeOpen(false)
      await refreshList()
      setSelectedId(emailIds.length === 1 ? (emailIds[0] ?? null) : null)
    },
    [refreshList],
  )
  const handleRemoved = useCallback(
    async (emailId: string | null) => {
      setSelectedId((current) => (emailId === null || current === emailId ? null : current))
      await refreshList()
    },
    [refreshList],
  )
  const { refresh: refreshMailboxes } = mailboxes
  const handleFetched = useCallback(async () => {
    await Promise.all([refreshList(), refreshMailboxes()])
  }, [refreshList, refreshMailboxes])
  const handleChanged = useCallback(async () => {
    await Promise.all([refreshDetail(), refreshList()])
  }, [refreshDetail, refreshList])

  const actions = useInboxActions({
    onCreated: handleCreated,
    onRemoved: handleRemoved,
    onChanged: handleChanged,
  })
  const review = useDraftReview(
    detail.detail?.draft?.id ?? null,
    detail.detail?.email.id ?? '',
    handleChanged,
  )
  const error =
    [
      metaError,
      list.error,
      detail.error,
      overviewError,
      templates.error,
      mailboxes.error,
      labels.error,
      actions.error,
      review.error,
    ].find(Boolean) ?? null

  return (
    <main className={PAGE_CONTAINER}>
      <HomeHeader
        mailboxes={mailboxes.active}
        sendingEnabled={meta?.sendingEnabled ?? false}
        onFetched={handleFetched}
        manage={{
          meta,
          templates,
          mailboxes,
          labels,
          scenarios,
          models,
          sources,
          badges,
          onOpenEmail: setSelectedId,
        }}
      />
      <div className={TWO_PANE_GRID}>
        <MailSidebar
          query={query}
          overview={overview}
          labels={labels.labels}
          isOutboxOpen={isOutboxOpen}
          onOpenOutbox={openOutbox}
          onChange={showList}
          onCompose={openCompose}
        />
        <Show
          when={selectedId !== null}
          fallback={
            isOutboxOpen ? (
              <OutboxCard />
            ) : (
              <InboxCard
                emails={list.emails}
                actions={actions}
                query={query}
                overview={overview}
                labels={labels.labels}
                hiddenBadges={badges.hidden}
                fetchMailbox={fetchMailbox}
                onQueryChange={changeQuery}
                onSelect={setSelectedId}
                onFetched={handleFetched}
              />
            )
          }
        >
          <ReviewCard
            detail={detail.detail}
            meta={meta}
            review={review}
            actions={actions}
            labels={labels.labels}
            tones={templates.activeTones}
            instructions={templates.activeInstructions}
            onChanged={handleChanged}
            onBack={closeEmail}
          />
        </Show>
      </div>
      <ComposeDialog
        open={isComposeOpen}
        onClose={closeCompose}
        meta={meta}
        actions={actions}
        mailboxes={mailboxes.active}
        tones={templates.activeTones}
        instructions={templates.activeInstructions}
      />
      <ErrorNotice error={error} />
      <SiteFooter />
    </main>
  )
}
