'use client'

import { useCallback } from 'react'

import { Button, ButtonSize, ButtonVariant, RefreshIcon, SendIcon, Show } from '@design-system'
import { ACTIVITY_ICON_SEND, ACTIVITY_ROW } from '@design-system/styles/reply.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useMailActivity } from '@contexts/MailActivityContext'
import type { MailboxView } from '@generated/openapi'
import { AUTO_FETCH_INTERVAL_MS } from '@constants/app.constants'
import { useAsyncAction } from '@hooks/useAsyncAction'
import { useInterval } from '@hooks/useInterval'
import { useSyncLimitToast } from '@hooks/useSyncLimitToast'
import { useOutboxActivity } from '@hooks/useOutboxActivity'
import { syncMailbox } from '@requests/connections.requests'

export type MailActivityProps = {
  mailboxes: MailboxView[]
  sendingEnabled: boolean
  onFetched: () => Promise<void>
}

export const MailActivity = ({ mailboxes, sendingEnabled, onFetched }: MailActivityProps) => {
  const { t } = useI18n()
  const { isFetching, track } = useMailActivity()
  const { isSending } = useOutboxActivity(sendingEnabled)
  const notifyLimit = useSyncLimitToast()
  const connected = mailboxes.filter((mailbox) => mailbox.connection)
  const refreshAll = useCallback(async () => {
    try {
      notifyLimit(await track(Promise.all(connected.map((mailbox) => syncMailbox(mailbox.id)))))
    } finally {
      await onFetched()
    }
  }, [connected, track, onFetched, notifyLimit])
  const refresh = useAsyncAction(refreshAll)
  const autoFetch = useCallback(() => {
    if (document.visibilityState === 'visible' && !isFetching) void refresh.run()
  }, [isFetching, refresh])
  useInterval(autoFetch, AUTO_FETCH_INTERVAL_MS, connected.length > 0)

  return (
    <>
      <Show when={isFetching}>
        <span role="status" className={ACTIVITY_ROW}>
          {t('activity.fetching')}
        </span>
      </Show>
      <Show when={isSending}>
        <span role="status" className={ACTIVITY_ROW}>
          <SendIcon className={ACTIVITY_ICON_SEND} />
          {t('activity.sending')}
        </span>
      </Show>
      <Button
        variant={ButtonVariant.Ghost}
        size={ButtonSize.IconRound}
        disabled={connected.length === 0 || isFetching}
        loading={refresh.isPending}
        aria-label={t('activity.refresh')}
        title={t('activity.refresh')}
        onClick={refresh.run}
      >
        <RefreshIcon className="size-4" />
      </Button>
      <ErrorNotice error={refresh.error} />
    </>
  )
}
