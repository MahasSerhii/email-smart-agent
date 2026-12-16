'use client'

import { Badge, BadgeVariant, DatabaseIcon, Show } from '@design-system'
import { SOURCES_USED_ROW } from '@design-system/styles/reply.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { useI18n } from '@contexts/I18nContext'
import type { SourceUseView } from '@generated/openapi'

export type SourcesUsedProps = { sources: SourceUseView[] }

export const SourcesUsed = ({ sources }: SourcesUsedProps) => {
  const { t } = useI18n()
  return (
    <Show when={sources.length > 0}>
      <div className={SOURCES_USED_ROW} aria-label={t('sources.used')}>
        <DatabaseIcon className="size-4" />
        <span className={TEXT_MUTED}>{t('sources.used')}</span>
        {sources.map((item) => (
          <Badge key={item.id} variant={BadgeVariant.Info} title={t(`sources.kind.${item.kind}`)}>
            {item.name}
          </Badge>
        ))}
      </div>
    </Show>
  )
}
