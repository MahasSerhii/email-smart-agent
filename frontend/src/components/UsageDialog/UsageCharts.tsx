import type { UsageSummary } from '@generated/openapi'
import {
  BarChart,
  BarDirection,
  BarTone,
  Show,
  STACK,
  STACK_TIGHT,
  TEXT_MUTED,
} from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import type { MessageKey } from '@locales'

import { formatCount, formatMoney } from './UsageTotalsTable'

const KNOWN_KINDS = ['chat', 'transcription']
const DAY_LABEL_START = 5
const LEGEND_SWATCH = 'inline-block size-2.5 rounded-sm'

export const useKindLabel = (): ((kind: string) => string) => {
  const { t } = useI18n()
  return (kind) => (KNOWN_KINDS.includes(kind) ? t(`usage.kind.${kind}` as MessageKey) : kind)
}

export type UsageChartsProps = { summary: UsageSummary }

export const UsageCharts = ({ summary }: UsageChartsProps) => {
  const { t } = useI18n()
  const kindLabel = useKindLabel()

  const days = summary.daily.map((day) => ({
    label: day.day.slice(DAY_LABEL_START),
    caption: t('usage.dayCaption', {
      day: day.day,
      tokens: formatCount(day.tokensIn + day.tokensOut),
      cost: formatMoney(day.costUsd),
    }),
    segments: [
      {
        value: day.tokensIn,
        tone: BarTone.Primary,
        title: `${t('usage.tokensIn')}: ${formatCount(day.tokensIn)}`,
      },
      {
        value: day.tokensOut,
        tone: BarTone.Accent,
        title: `${t('usage.tokensOut')}: ${formatCount(day.tokensOut)}`,
      },
    ],
  }))

  const models = summary.monthByModel.map((item) => ({
    label: item.model,
    caption: t('usage.modelCaption', {
      kind: kindLabel(item.kind),
      tokens: formatCount(item.tokensIn + item.tokensOut),
      cost: formatMoney(item.costUsd),
    }),
    segments: [
      { value: item.tokensIn, tone: BarTone.Primary },
      { value: item.tokensOut, tone: BarTone.Accent },
    ],
  }))

  return (
    <div className={STACK}>
      <div className={STACK_TIGHT}>
        <p className={TEXT_MUTED}>{t('usage.daily')}</p>
        <BarChart items={days} ariaLabel={t('usage.chartDaily')} direction={BarDirection.Columns} />
        <p className={`${TEXT_MUTED} flex gap-4`}>
          <span className="flex items-center gap-1.5">
            <span className={`${LEGEND_SWATCH} bg-primary/70`} />
            {t('usage.tokensIn')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`${LEGEND_SWATCH} bg-ring`} />
            {t('usage.tokensOut')}
          </span>
        </p>
      </div>
      <Show when={models.length > 0}>
        <div className={STACK_TIGHT}>
          <p className={TEXT_MUTED}>{t('usage.byModel')}</p>
          <BarChart
            items={models}
            ariaLabel={t('usage.chartModels')}
            direction={BarDirection.Rows}
          />
        </div>
      </Show>
    </div>
  )
}
