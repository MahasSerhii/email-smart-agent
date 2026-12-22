'use client'

import { useCallback, useState } from 'react'

import { BotIcon, Show, Switch, UserIcon } from '@design-system'

import { ConfirmDialog } from '@components/ConfirmDialog/ConfirmDialog'
import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useAutoReply } from '@hooks/useAutoReply'

export type AutoReplyToggleProps = { offline?: boolean }

export const AutoReplyToggle = ({ offline = false }: AutoReplyToggleProps) => {
  const { t } = useI18n()
  const { enabled, isLoaded, action } = useAutoReply()
  const [isConfirming, setIsConfirming] = useState(false)
  const { run } = action
  const change = useCallback(
    (next: boolean) => {
      if (next) setIsConfirming(true)
      else void run(false)
    },
    [run],
  )
  const closeConfirm = useCallback(() => setIsConfirming(false), [])
  const confirm = useCallback(async () => {
    await run(true)
    setIsConfirming(false)
  }, [run])
  return (
    <>
      <Switch
        checked={enabled}
        onChange={change}
        disabled={!isLoaded || action.isPending || offline}
        title={t(offline ? 'autoReply.offline' : 'autoReply.hint')}
      >
        <Show when={enabled} fallback={<UserIcon className="size-4" />}>
          <BotIcon className="size-4" />
        </Show>
        {t(enabled ? 'autoReply.on' : 'autoReply.off')}
      </Switch>
      <ConfirmDialog
        open={isConfirming}
        title={t('autoReply.confirmTitle')}
        message={t('autoReply.confirmMessage')}
        confirmLabel={t('autoReply.confirm')}
        isPending={action.isPending}
        onConfirm={confirm}
        onClose={closeConfirm}
      />
      <ErrorNotice error={action.error} />
    </>
  )
}
