'use client'

import { SCROLL_LIST, Show } from '@design-system'
import { EMPTY_STATE, LIST_RESET } from '@design-system/styles/email.styles'

import { EmailView, type BadgeKey } from '@constants/api.enums'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView } from '@generated/openapi'

import { EmailListItem, type EmailListItemProps } from './EmailListItem'

export type EmailListProps = Pick<
  EmailListItemProps,
  'onSelect' | 'onRemove' | 'onTrash' | 'onRestore' | 'onFlag' | 'onToggle'
> & {
  emails: EmailSummary[]
  view: EmailView
  labels: LabelView[]
  hiddenBadges?: ReadonlySet<BadgeKey>
  selected?: ReadonlySet<string>
}

export const EmailList = ({
  emails,
  view,
  labels,
  hiddenBadges,
  selected,
  ...handlers
}: EmailListProps) => {
  const { t } = useI18n()
  const emptyKey =
    view === EmailView.All || view === EmailView.Inbox ? 'inbox.empty' : 'inbox.emptyFolder'
  return (
    <div className={SCROLL_LIST}>
      <Show when={emails.length > 0} fallback={<p className={EMPTY_STATE}>{t(emptyKey)}</p>}>
        <ul aria-label={t('inbox.listLabel')} className={LIST_RESET}>
          {emails.map((email) => (
            <EmailListItem
              key={email.id}
              email={email}
              view={view}
              labels={labels}
              hiddenBadges={hiddenBadges}
              checked={selected?.has(email.id) ?? false}
              {...handlers}
            />
          ))}
        </ul>
      </Show>
    </div>
  )
}
