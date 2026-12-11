import type { UsageByKind, UsageTotals } from '@generated/openapi'

import { Show } from '@design-system'

import { useI18n } from '@contexts/I18nContext'

const COST_DECIMALS = 4
const TABLE = 'w-full text-sm'
const CELL = 'py-1 pr-3 text-right tabular-nums'
const LABEL_CELL = 'py-1 pr-3 text-left'
const HEAD = 'py-1 pr-3 text-right font-medium text-muted-foreground'

export const formatCount = (value: number): string => Math.round(value).toLocaleString()
export const formatMoney = (value: number): string => value.toFixed(COST_DECIMALS)

export type UsageTotalsRow = { label: string; totals: UsageTotals | UsageByKind }

const Row = ({ label, totals }: UsageTotalsRow) => (
  <tr>
    <th scope="row" className={LABEL_CELL}>
      {label}
    </th>
    <td className={CELL}>{formatCount(totals.calls)}</td>
    <td className={CELL}>{formatCount(totals.tokensIn)}</td>
    <td className={CELL}>{formatCount(totals.tokensOut)}</td>
    <td className={CELL}>{formatMoney(totals.costUsd)}</td>
  </tr>
)

export type UsageTotalsTableProps = { rows: UsageTotalsRow[]; withHeader?: boolean }

export const UsageTotalsTable = ({ rows, withHeader = false }: UsageTotalsTableProps) => {
  const { t } = useI18n()
  return (
    <table className={TABLE}>
      <Show when={withHeader}>
        <thead>
          <tr>
            <th scope="col" className={LABEL_CELL} />
            <th scope="col" className={HEAD}>
              {t('usage.calls')}
            </th>
            <th scope="col" className={HEAD}>
              {t('usage.tokensIn')}
            </th>
            <th scope="col" className={HEAD}>
              {t('usage.tokensOut')}
            </th>
            <th scope="col" className={HEAD}>
              {t('usage.cost')}
            </th>
          </tr>
        </thead>
      </Show>
      <tbody>
        {rows.map((row) => (
          <Row key={row.label} {...row} />
        ))}
      </tbody>
    </table>
  )
}
