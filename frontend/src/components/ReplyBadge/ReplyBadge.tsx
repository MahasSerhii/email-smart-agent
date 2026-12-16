'use client'

import { Badge, BadgeVariant, BotIcon, UserIcon } from '@design-system'

import { OutboxOrigin } from '@constants/api.enums'
import { useI18n } from '@contexts/I18nContext'

export type ReplyBadgeProps = { origin: OutboxOrigin | `${OutboxOrigin}` }

export const ReplyBadge = ({ origin }: ReplyBadgeProps) => {
  const { t } = useI18n()
  const isAuto = origin === OutboxOrigin.Auto
  return (
    <Badge
      variant={isAuto ? BadgeVariant.Info : BadgeVariant.Neutral}
      title={t(isAuto ? 'reply.origin.auto.title' : 'reply.origin.manual.title')}
      className="inline-flex items-center gap-1"
    >
      {isAuto ? <BotIcon className="size-3.5" /> : <UserIcon className="size-3.5" />}
      {t(isAuto ? 'reply.origin.auto' : 'reply.origin.manual')}
    </Badge>
  )
}
