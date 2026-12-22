'use client'

import {
  Alert,
  AlertVariant,
  Button,
  ButtonSize,
  ButtonVariant,
  Show,
  STACK_TIGHT,
} from '@design-system'

import { RunStatus } from '@constants/api.enums'
import { useI18n } from '@contexts/I18nContext'
import type { EmailDetail } from '@generated/openapi'

export type ReviewNoticesProps = {
  detail: EmailDetail
  onRetry?: () => void
  isRetrying?: boolean
}

export const ReviewNotices = ({ detail, onRetry, isRetrying = false }: ReviewNoticesProps) => {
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
          <Show when={onRetry}>
            {(retry) => (
              <Button
                className="mt-2"
                size={ButtonSize.Sm}
                variant={ButtonVariant.Outline}
                loading={isRetrying}
                onClick={retry}
              >
                {t('review.retry')}
              </Button>
            )}
          </Show>
        </Alert>
      </Show>
    </div>
  )
}
