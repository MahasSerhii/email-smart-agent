'use client'

import { useMemo } from 'react'

import { Badge, BadgeVariant, Show } from '@design-system'
import { ROW } from '@design-system/styles/layout.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { useI18n } from '@contexts/I18nContext'
import type { MailboxView } from '@generated/openapi'

export type ConnectedAccountProps = {
  mailboxes: MailboxView[]
  offline?: boolean
}

export const ConnectedAccount = ({ mailboxes, offline = false }: ConnectedAccountProps) => {
  const { t } = useI18n()
  const connected = useMemo(() => mailboxes.filter((mailbox) => mailbox.connection), [mailboxes])
  const first = connected[0]?.connection ?? null
  return (
    <Show when={first}>
      {(connection) => (
        <p className={`${ROW} text-sm`} title={connected.map((box) => box.name).join(', ')}>
          <Badge
            variant={offline || connection.lastError ? BadgeVariant.Danger : BadgeVariant.Success}
          >
            {t(
              offline
                ? 'header.offline'
                : connection.lastError
                  ? 'header.connectionError'
                  : 'header.connected',
            )}
          </Badge>
          <span>{connection.username}</span>
          <Show when={connected.length > 1}>
            <span className={TEXT_MUTED}>+{connected.length - 1}</span>
          </Show>
        </p>
      )}
    </Show>
  )
}
