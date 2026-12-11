'use client'

import { Badge, Show, STACK_TIGHT } from '@design-system'
import { ROW_BETWEEN } from '@design-system/styles/layout.styles'
import { STEP_DETAIL, STEP_ROW } from '@design-system/styles/email.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { STEP_STATUS_BADGES, STEP_TITLES } from '@constants/email.constants'
import { StepType } from '@constants/api.enums'
import { useI18n } from '@contexts/I18nContext'
import type { RunStepView } from '@generated/openapi'
import { summarizeJson } from '@utils/json-summary'

export type RunTimelineProps = { steps: RunStepView[] }

const hasContent = (data: object): boolean => Object.keys(data).length > 0

export const RunTimeline = ({ steps }: RunTimelineProps) => {
  const { t } = useI18n()
  return (
    <ol className={STACK_TIGHT} aria-label={t('review.timeline')}>
      {steps.map((step) => {
        const badge = STEP_STATUS_BADGES[step.status]
        const titleKey = STEP_TITLES[step.name]
        return (
          <li key={step.seq} className={STEP_ROW}>
            <div className={ROW_BETWEEN}>
              <span className="font-medium">{titleKey ? t(titleKey) : step.name}</span>
              <Badge variant={badge.variant}>{t(badge.label)}</Badge>
            </div>
            <p className={TEXT_MUTED}>
              {step.type === StepType.Llm
                ? t('step.llmMeta', { tokens: step.tokens, ms: step.durationMs })
                : t('step.toolMeta', { ms: step.durationMs })}
            </p>
            <Show when={step.type === StepType.Tool && hasContent(step.input)}>
              <p className={STEP_DETAIL}>
                {t('step.input')}: {summarizeJson(step.input)}
              </p>
            </Show>
            <Show when={hasContent(step.output)}>
              <p className={STEP_DETAIL}>
                {t('step.output')}: {summarizeJson(step.output)}
              </p>
            </Show>
          </li>
        )
      })}
    </ol>
  )
}
