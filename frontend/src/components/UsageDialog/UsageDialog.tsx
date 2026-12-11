'use client'

import { Modal, ModalSize, Show, STACK, STACK_TIGHT, TEXT_BODY, TEXT_MUTED } from '@design-system'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useUsageSummary } from '@hooks/useUsageSummary'

import { UsageCharts, useKindLabel } from './UsageCharts'
import { UsageTotalsTable, formatMoney } from './UsageTotalsTable'

export type UsageDialogProps = {
  open: boolean
  onClose: () => void
}

export const UsageDialog = ({ open, onClose }: UsageDialogProps) => {
  const { t } = useI18n()
  const { summary, loading, error } = useUsageSummary(open)
  const kindLabel = useKindLabel()

  return (
    <Modal
      open={open}
      title={t('usage.title')}
      closeLabel={t('usage.close')}
      size={ModalSize.Lg}
      onClose={onClose}
    >
      <div className={STACK}>
        <p className={TEXT_BODY}>{t('usage.intro')}</p>
        <Show when={loading && !summary}>
          <p className={TEXT_MUTED}>{t('usage.loading')}</p>
        </Show>
        <ErrorNotice error={error} />
        <Show when={summary}>
          {(data) => (
            <div className={STACK}>
              <UsageTotalsTable
                withHeader
                rows={[
                  { label: t('usage.today'), totals: data.today },
                  { label: t('usage.month'), totals: data.month },
                ]}
              />
              <Show
                when={data.month.calls > 0}
                fallback={<p className={TEXT_MUTED}>{t('usage.empty')}</p>}
              >
                <UsageCharts summary={data} />
                <div className={STACK_TIGHT}>
                  <p className={TEXT_MUTED}>{t('usage.byKind')}</p>
                  <UsageTotalsTable
                    rows={data.monthByKind.map((item) => ({
                      label: kindLabel(item.kind),
                      totals: item,
                    }))}
                  />
                </div>
              </Show>
              <Show when={data.monthlyBudgetUsd > 0}>
                <p className={TEXT_BODY}>
                  {t('usage.budget', {
                    used: formatMoney(data.month.costUsd),
                    budget: formatMoney(data.monthlyBudgetUsd),
                  })}
                </p>
              </Show>
              <p className={TEXT_MUTED}>{t('usage.note')}</p>
            </div>
          )}
        </Show>
      </div>
    </Modal>
  )
}
