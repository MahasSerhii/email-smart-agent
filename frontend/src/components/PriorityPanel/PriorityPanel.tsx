'use client'

import { Show, STACK } from '@design-system'
import { SECTION_TITLE } from '@design-system/styles/email.styles'
import { PRIORITY_REASON, PRIORITY_SCORE } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { PriorityBadge } from '@components/PriorityBadge/PriorityBadge'
import { useI18n } from '@contexts/I18nContext'
import type { PriorityView } from '@generated/openapi'
import { formatPoints } from '@utils/priority'

export type PriorityPanelProps = { priority: PriorityView }

export const PriorityPanel = ({ priority }: PriorityPanelProps) => {
  const { t } = useI18n()
  return (
    <section className={STACK}>
      <h4 className={SECTION_TITLE}>{t('priority.title')}</h4>
      <div className="flex items-center gap-3">
        <span className={PRIORITY_SCORE} aria-label={t('priority.score')}>
          {priority.score}
        </span>
        <Show when={priority.level}>{(level) => <PriorityBadge level={level} />}</Show>
      </div>
      <Show when={priority.reasons.length === 0}>
        <p className={TEXT_MUTED}>{t('priority.none')}</p>
      </Show>
      <ul className={STACK}>
        {priority.reasons.map((reason) => (
          <li key={reason.ruleId} className={PRIORITY_REASON}>
            <span>{reason.name}</span>
            <span className={TEXT_MUTED}>{formatPoints(reason.score)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
