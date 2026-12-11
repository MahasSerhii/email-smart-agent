'use client'

import { useMemo } from 'react'

import { Show } from '@design-system'
import { SIDEBAR_STAT_ROW, SIDEBAR_STATS } from '@design-system/styles/layout.styles'
import { STAT_GRID, STAT_TILE, STAT_VALUE } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { useI18n } from '@contexts/I18nContext'
import type { OverviewView } from '@generated/openapi'
import type { MessageKey } from '@locales'

export type OverviewBarProps = { overview: OverviewView | null; compact?: boolean }

interface Stat {
  key: keyof Pick<
    OverviewView,
    'total' | 'awaitingReview' | 'approved' | 'rejected' | 'escalated' | 'processing' | 'failed'
  >
  label: MessageKey
}

const STATS: Stat[] = [
  { key: 'total', label: 'overview.total' },
  { key: 'awaitingReview', label: 'overview.awaitingReview' },
  { key: 'approved', label: 'overview.approved' },
  { key: 'rejected', label: 'overview.rejected' },
  { key: 'escalated', label: 'overview.escalated' },
  { key: 'processing', label: 'overview.processing' },
  { key: 'failed', label: 'overview.failed' },
]

export const OverviewBar = ({ overview, compact = false }: OverviewBarProps) => {
  const { t } = useI18n()
  const tiles = useMemo(
    () => STATS.map((stat) => ({ ...stat, value: overview?.[stat.key] ?? 0 })),
    [overview],
  )
  return (
    <Show when={overview}>
      <Show when={compact}>
        <section aria-label={t('overview.title')} className={SIDEBAR_STATS}>
          {tiles.map((tile) => (
            <div key={tile.key} className={SIDEBAR_STAT_ROW}>
              <span>{t(tile.label)}</span>
              <span>{tile.value}</span>
            </div>
          ))}
        </section>
      </Show>
      <Show when={!compact}>
        <section aria-label={t('overview.title')} className={STAT_GRID}>
          {tiles.map((tile) => (
            <div key={tile.key} className={STAT_TILE}>
              <span className={STAT_VALUE}>{tile.value}</span>
              <span className={TEXT_MUTED}>{t(tile.label)}</span>
            </div>
          ))}
        </section>
      </Show>
    </Show>
  )
}
