'use client'

import { Alert, AlertVariant, Show, STACK_TIGHT } from '@design-system'

import { RunStatus } from '@constants/api.enums'
import { useI18n } from '@contexts/I18nContext'
import type { EmailDetail } from '@generated/openapi'

export type ReviewNoticesProps = { detail: EmailDetail }

export const ReviewNotices = ({ detail }: ReviewNoticesProps) => {
  const { t } = useI18n()
  const { email, run } = detail
  const hasNotice =
    email.injectionSuspected ||
    run?.status === RunStatus.Escalated ||
    run?.status === RunStatus.Failed
  if (!hasNotice) return null
  return (
    <div className={STACK_TIGHT}>
      <Show when={email.injectionSuspected}>
        <Alert variant={AlertVariant.Danger}>{t('review.injectionNotice')}</Alert>
      </Show>
      <Show when={run?.status === RunStatus.Escalated}>
        <Alert variant={AlertVariant.Warning}>
          <p className="font-medium">{t('review.escalatedTitle')}</p>
          <p>{run?.error ?? t('review.escalatedFallback')}</p>
        </Alert>
      </Show>
      <Show when={run?.status === RunStatus.Failed}>
        <Alert variant={AlertVariant.Danger}>
          <p className="font-medium">{t('review.failedTitle')}</p>
          <p>{run?.error ?? t('review.failedFallback')}</p>
        </Alert>
      </Show>
    </div>
  )
}
