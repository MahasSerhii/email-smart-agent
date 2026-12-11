'use client'

import { CARD_FIT, Card, Show } from '@design-system'

import { EmailList } from '@components/EmailList/EmailList'
import { FetchEmailsPanel } from '@components/FetchEmailsPanel/FetchEmailsPanel'
import { InboxToolbar } from '@components/InboxToolbar/InboxToolbar'
import { EmailView } from '@constants/api.enums'
import { VIEW_LABELS } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView, MailboxView, OverviewView } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'
import type { EmailQuery } from '@requests/emails.requests'

export type InboxCardProps = {
  emails: EmailSummary[]
  actions: ReturnType<typeof useInboxActions>
  query: EmailQuery
  overview: OverviewView | null
  labels: LabelView[]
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
  onQueryChange,
  fetchMailbox,
  onSelect,
  onFetched,
}: InboxCardProps) => {
  const { t } = useI18n()
  const isPlainInbox =
    (query.view === EmailView.Inbox || query.view === EmailView.All) &&
    !query.search &&
    query.labelId === null
  const offerFetch = fetchMailbox !== null && emails.length === 0 && isPlainInbox
  return (
    <Card title={t(VIEW_LABELS[query.view])} className={CARD_FIT} scrollBody>
      <InboxToolbar
        query={query}
        overview={overview}
        emptyingTrash={actions.emptyTrash.isPending}
        onChange={onQueryChange}
        onEmptyTrash={actions.emptyTrash.run}
      />
      <Show
        when={offerFetch ? fetchMailbox : null}
        fallback={
          <EmailList
            emails={emails}
            view={query.view}
            labels={labels}
            onSelect={onSelect}
            onRemove={actions.remove.run}
            onTrash={actions.trash.run}
            onRestore={actions.restore.run}
            onFlag={actions.flag.run}
          />
        }
      >
        {(mailbox) => <FetchEmailsPanel mailbox={mailbox} onChanged={onFetched} />}
      </Show>
    </Card>
  )
}
