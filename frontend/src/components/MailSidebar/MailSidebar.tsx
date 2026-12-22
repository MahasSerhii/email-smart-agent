'use client'

import { Fragment, useCallback, useMemo } from 'react'

import { Button, ButtonSize, PencilIcon, SendIcon, Show } from '@design-system'
import { SIDEBAR_COLUMN, SIDEBAR_NOTE } from '@design-system/styles/layout.styles'
import { LABEL_DOT_CLASSES } from '@design-system/styles/label.styles'

import type { EmailStatus } from '@constants/api.enums'
import { EmailView } from '@constants/api.enums'
import { VIEW_LABELS } from '@constants/email.constants'
import { STATUS_ITEMS, VIEW_ICONS } from '@constants/sidebar.constants'
import { useI18n } from '@contexts/I18nContext'
import type { LabelView, OverviewView } from '@generated/openapi'
import type { EmailQuery } from '@requests/emails.requests'

import { SidebarItem } from './SidebarItem'
import { SidebarSection } from './SidebarSection'

export type MailSidebarProps = {
  query: EmailQuery
  overview: OverviewView | null
  labels: LabelView[]
  isOutboxOpen: boolean
  onOpenOutbox: () => void
  onChange: (patch: Partial<EmailQuery>) => void
  onCompose: () => void
}

const VIEWS = Object.values(EmailView)

export const MailSidebar = ({
  query,
  overview,
  labels,
  isOutboxOpen,
  onOpenOutbox,
  onChange,
  onCompose,
}: MailSidebarProps) => {
  const { t } = useI18n()
  const selectView = useCallback(
    (view: EmailView) => () => onChange({ view, status: null }),
    [onChange],
  )
  const selectStatus = useCallback(
    (status: EmailStatus) => () =>
      onChange(query.status === status ? { status: null } : { view: EmailView.Inbox, status }),
    [onChange, query.status],
  )
  const pickLabel = useCallback(
    (id: string) => () => onChange({ labelId: query.labelId === id ? null : id }),
    [onChange, query.labelId],
  )
  const counts: Record<EmailView, number> = {
    [EmailView.All]: (overview?.total ?? 0) + (overview?.spam ?? 0),
    [EmailView.Inbox]: overview?.total ?? 0,
    [EmailView.Important]: overview?.starred ?? 0,
    [EmailView.Spam]: overview?.spam ?? 0,
    [EmailView.Trash]: overview?.trashed ?? 0,
  }
  const sidebarLabels = useMemo(() => labels.filter((label) => label.showInSidebar), [labels])
  const labelCounts = useMemo(
    () => new Map((overview?.byLabel ?? []).map((item) => [item.labelId, item.total])),
    [overview],
  )

  return (
    <aside className={SIDEBAR_COLUMN}>
      <Button size={ButtonSize.Sm} onClick={onCompose}>
        <PencilIcon className="size-4" />
        {t('compose.open')}
      </Button>
      <SidebarSection title={t('sidebar.mail')}>
        {VIEWS.map((view) => (
          <Fragment key={view}>
            <SidebarItem
              icon={VIEW_ICONS[view]}
              label={t(VIEW_LABELS[view])}
              count={counts[view]}
              active={!isOutboxOpen && query.view === view && query.status === null}
              onClick={selectView(view)}
            />
            <Show when={view === EmailView.Inbox}>
              <SidebarItem
                icon={SendIcon}
                label={t('outbox.link')}
                count={overview?.outbox ?? 0}
                active={isOutboxOpen}
                onClick={onOpenOutbox}
              />
            </Show>
          </Fragment>
        ))}
      </SidebarSection>
      <Show when={sidebarLabels.length > 0}>
        <SidebarSection title={t('sidebar.labels')}>
          {sidebarLabels.map((label) => (
            <SidebarItem
              key={label.id}
              dotClassName={LABEL_DOT_CLASSES[label.color]}
              label={label.name}
              count={labelCounts.get(label.id) ?? 0}
              active={query.labelId === label.id}
              onClick={pickLabel(label.id)}
            />
          ))}
        </SidebarSection>
      </Show>
      <SidebarSection title={t('sidebar.status')}>
        {STATUS_ITEMS.map((item) => (
          <SidebarItem
            key={item.status}
            icon={item.icon}
            label={t(item.label)}
            count={overview?.[item.count] ?? 0}
            active={!isOutboxOpen && query.status === item.status}
            onClick={selectStatus(item.status)}
          />
        ))}
      </SidebarSection>
      <Show when={(overview?.ignored ?? 0) > 0}>
        <p className={SIDEBAR_NOTE}>{t('overview.ignored', { count: overview?.ignored ?? 0 })}</p>
      </Show>
    </aside>
  )
}
