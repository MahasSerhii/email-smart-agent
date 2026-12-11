'use client'

import { Fragment, useCallback, useState } from 'react'

import { Button, ButtonSize, ButtonVariant, PencilIcon, SendIcon, Show } from '@design-system'
import { SIDEBAR_COLUMN, SIDEBAR_ITEM } from '@design-system/styles/layout.styles'
import { LABEL_PICKER_ROW } from '@design-system/styles/label.styles'

import { LabelBadge } from '@components/LabelBadge/LabelBadge'
import { OutboxDialog } from '@components/OutboxDialog/OutboxDialog'
import { OverviewBar } from '@components/OverviewBar/OverviewBar'
import { EmailView } from '@constants/api.enums'
import { VIEW_LABELS } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { LabelView, OverviewView } from '@generated/openapi'
import type { EmailQuery } from '@requests/emails.requests'

import { SidebarSection } from './SidebarSection'

export type MailSidebarProps = {
  query: EmailQuery
  overview: OverviewView | null
  labels: LabelView[]
  sendingEnabled: boolean
  onChange: (patch: Partial<EmailQuery>) => void
  onCompose: () => void
}

const VIEWS = Object.values(EmailView)

export const MailSidebar = ({
  query,
  overview,
  labels,
  sendingEnabled,
  onChange,
  onCompose,
}: MailSidebarProps) => {
  const { t } = useI18n()
  const [isOutboxOpen, setIsOutboxOpen] = useState(false)
  const openOutbox = useCallback(() => setIsOutboxOpen(true), [])
  const closeOutbox = useCallback(() => setIsOutboxOpen(false), [])
  const selectView = useCallback((view: EmailView) => () => onChange({ view }), [onChange])
  const pickLabel = useCallback(
    (id: string) => onChange({ labelId: query.labelId === id ? null : id }),
    [onChange, query.labelId],
  )
  const counts: Record<EmailView, number> = {
    [EmailView.All]: (overview?.total ?? 0) + (overview?.spam ?? 0),
    [EmailView.Inbox]: overview?.total ?? 0,
    [EmailView.Important]: overview?.starred ?? 0,
    [EmailView.Spam]: overview?.spam ?? 0,
    [EmailView.Trash]: overview?.trashed ?? 0,
  }
  const variantFor = (selected: boolean) =>
    selected ? ButtonVariant.Secondary : ButtonVariant.Ghost

  return (
    <aside className={SIDEBAR_COLUMN}>
      <Button onClick={onCompose}>
        <PencilIcon className="size-4" />
        {t('compose.open')}
      </Button>
      <SidebarSection title={t('sidebar.mail')}>
        {VIEWS.map((view) => (
          <Fragment key={view}>
            <Button
              size={ButtonSize.Sm}
              variant={variantFor(query.view === view)}
              aria-current={query.view === view ? 'page' : undefined}
              className={SIDEBAR_ITEM}
              onClick={selectView(view)}
            >
              <span>{t(VIEW_LABELS[view])}</span>
              <span>{counts[view]}</span>
            </Button>
            <Show when={view === EmailView.Inbox}>
              <Button
                size={ButtonSize.Sm}
                variant={ButtonVariant.Ghost}
                className={SIDEBAR_ITEM}
                onClick={openOutbox}
              >
                <span>{t('outbox.link')}</span>
                <SendIcon className="size-4" />
              </Button>
            </Show>
          </Fragment>
        ))}
      </SidebarSection>
      <Show when={labels.length > 0}>
        <SidebarSection title={t('sidebar.labels')}>
          <div className={`${LABEL_PICKER_ROW} px-3`}>
            {labels.map((label) => (
              <LabelBadge
                key={label.id}
                label={label}
                selected={query.labelId === label.id}
                onClick={pickLabel}
              />
            ))}
          </div>
        </SidebarSection>
      </Show>
      <SidebarSection title={t('sidebar.status')}>
        <OverviewBar overview={overview} compact />
      </SidebarSection>
      <OutboxDialog open={isOutboxOpen} sendingEnabled={sendingEnabled} onClose={closeOutbox} />
    </aside>
  )
}
