'use client'

import { BotIcon, Switch } from '@design-system'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useAutoReply } from '@hooks/useAutoReply'

export const AutoReplyToggle = () => {
  const { t } = useI18n()
  const { enabled, isLoaded, action } = useAutoReply()
  return (
    <>
      <Switch
        checked={enabled}
        onChange={action.run}
        disabled={!isLoaded || action.isPending}
        title={t('autoReply.hint')}
      >
        <BotIcon className="size-4" />
        {t('autoReply.label')}
      </Switch>
      <ErrorNotice error={action.error} />
    </>
  )
}
