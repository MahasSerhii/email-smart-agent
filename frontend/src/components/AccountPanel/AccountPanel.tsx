'use client'

import { useCallback } from 'react'

import { Badge, BadgeVariant, Button, ButtonVariant, Show, STACK } from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import { MANAGER_LIST, MANAGER_ROW } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import type { MailboxView } from '@generated/openapi'
import { useConnection } from '@hooks/useConnection'
import { formatDateTime } from '@utils/email-format'

type AccountRowProps = {
  mailbox: MailboxView
  onChanged: () => Promise<void>
}

const AccountRow = ({ mailbox, onChanged }: AccountRowProps) => {
  const { t, locale } = useI18n()
  const { test, tested, error } = useConnection(mailbox.id, onChanged)
  const runTest = useCallback(() => test.run(), [test])
  const info = mailbox.connection
  if (!info) return null
  return (
    <li className={`${MANAGER_ROW} flex-col items-stretch`}>
      <p className="flex flex-wrap items-center gap-2">
        <Badge variant={info.lastError ? BadgeVariant.Danger : BadgeVariant.Success}>
          {t(info.lastError ? 'header.connectionError' : 'header.connected')}
        </Badge>
        <span className="font-medium">{info.username}</span>
        <span className={TEXT_MUTED}>
          {info.host} · {info.folder}
        </span>
      </p>
      <p className={TEXT_MUTED}>
        {info.lastSyncedAt
          ? t('account.lastSynced', { time: formatDateTime(info.lastSyncedAt, locale) })
          : t('account.neverSynced')}
      </p>
      <Show when={info.lastError}>
        {(code) => (
          <p role="alert" className="text-sm text-danger">
            {t(`error.${code}`)}
          </p>
        )}
      </Show>
      <Show when={tested}>
        <p role="status" className={TEXT_MUTED}>
          {t('account.testOk')}
        </p>
      </Show>
      <ErrorNotice error={error} />
      <div className={ACTION_ROW}>
        <Button variant={ButtonVariant.Outline} loading={test.isPending} onClick={runTest}>
          {t('account.test')}
        </Button>
      </div>
    </li>
  )
}

export type AccountPanelProps = {
  mailboxes: MailboxView[]
  onChanged: () => Promise<void>
}

export const AccountPanel = ({ mailboxes, onChanged }: AccountPanelProps) => {
  const { t } = useI18n()
  const connected = mailboxes.filter((mailbox) => mailbox.connection)
  return (
    <div className={STACK}>
      <p className={TEXT_MUTED}>{t('account.hint')}</p>
      <Show when={connected.length > 0} fallback={<p role="status">{t('account.none')}</p>}>
        <ul className={MANAGER_LIST}>
          {connected.map((mailbox) => (
            <AccountRow key={mailbox.id} mailbox={mailbox} onChanged={onChanged} />
          ))}
        </ul>
      </Show>
    </div>
  )
}
