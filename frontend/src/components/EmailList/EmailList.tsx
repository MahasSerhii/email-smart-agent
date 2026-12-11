'use client'

import { SCROLL_LIST, Show } from '@design-system'
import { EMPTY_STATE, LIST_RESET } from '@design-system/styles/email.styles'

import type { EmailView } from '@constants/api.enums'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView } from '@generated/openapi'

import { EmailListItem, type EmailListItemProps } from './EmailListItem'

export type EmailListProps = Pick<
  EmailListItemProps,
  'onSelect' | 'onRemove' | 'onTrash' | 'onRestore' | 'onFlag'
> & {
  emails: EmailSummary[]
  view: EmailView
  labels: LabelView[]
}

export const EmailList = ({ emails, view, labels, ...handlers }: EmailListProps) => {
  const { t } = useI18n()
  return (
    <div className={SCROLL_LIST}>
      <Show when={emails.length > 0} fallback={<p className={EMPTY_STATE}>{t('inbox.empty')}</p>}>
        <ul aria-label={t('inbox.listLabel')} className={LIST_RESET}>
          {emails.map((email) => (
            <EmailListItem key={email.id} email={email} view={view} labels={labels} {...handlers} />
          ))}
        </ul>
      </Show>
    </div>
  )
}
