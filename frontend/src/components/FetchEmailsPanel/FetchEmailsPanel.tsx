'use client'

import { useCallback, useMemo, useState, type ChangeEvent } from 'react'

import { Button, FormField, Input, Show, STACK } from '@design-system'
import { FETCH_PANEL, FETCH_PERIOD_ROW } from '@design-system/styles/fetch.styles'
import { TEXT_HEADING, TEXT_MUTED } from '@design-system/styles/text.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { DEFAULT_FETCH_DAYS } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MailboxView } from '@generated/openapi'
import { useConnection } from '@hooks/useConnection'
import { daysAgo, isPeriodValid, toDateInput } from '@utils/date-range'

export type FetchEmailsPanelProps = {
  mailbox: MailboxView
  onChanged: () => Promise<void>
}

export const FetchEmailsPanel = ({ mailbox, onChanged }: FetchEmailsPanelProps) => {
  const { t } = useI18n()
  const today = useMemo(() => toDateInput(new Date()), [])
  const [since, setSince] = useState(() => toDateInput(daysAgo(DEFAULT_FETCH_DAYS)))
  const [until, setUntil] = useState(today)
  const { sync, synced, error } = useConnection(mailbox.id, onChanged)
  const valid = isPeriodValid(since, until)

  const changeSince = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setSince(event.target.value)
  }, [])
  const changeUntil = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setUntil(event.target.value)
  }, [])
  const fetchEmails = useCallback(
    () => sync.run({ since: since || null, until: until || null }),
    [sync, since, until],
  )

  return (
    <section className={FETCH_PANEL} aria-label={t('fetch.title')}>
      <div className={STACK}>
        <h3 className={TEXT_HEADING}>{t('fetch.title')}</h3>
        <p className={TEXT_MUTED}>
          {t('fetch.hint', { email: mailbox.connection?.username ?? mailbox.name })}
        </p>
      </div>
      <div className={FETCH_PERIOD_ROW}>
        <FormField
          id={`fetch-since-${mailbox.id}`}
          label={t('fetch.from')}
          error={valid ? undefined : t('fetch.periodInvalid')}
        >
          <Input
            id={`fetch-since-${mailbox.id}`}
            type="date"
            value={since}
            max={until || today}
            invalid={!valid}
            onChange={changeSince}
          />
        </FormField>
        <FormField id={`fetch-until-${mailbox.id}`} label={t('fetch.to')}>
          <Input
            id={`fetch-until-${mailbox.id}`}
            type="date"
            value={until}
            min={since || undefined}
            max={today}
            onChange={changeUntil}
          />
        </FormField>
      </div>
      <Show when={synced && synced.fetched === 0}>
        <p role="status" className={TEXT_MUTED}>
          {t('fetch.none')}
        </p>
      </Show>
      <ErrorNotice error={error} />
      <div>
        <Button loading={sync.isPending} disabled={!valid} onClick={fetchEmails}>
          {t('fetch.button')}
        </Button>
      </div>
    </section>
  )
}
