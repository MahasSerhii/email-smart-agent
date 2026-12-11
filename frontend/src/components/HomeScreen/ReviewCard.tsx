'use client'

import {
  ArrowLeftIcon,
  Button,
  ButtonSize,
  ButtonVariant,
  CARD_FIT,
  Card,
  Show,
} from '@design-system'
import { EMPTY_STATE } from '@design-system/styles/email.styles'

import { ReviewPanel } from '@components/ReviewPanel/ReviewPanel'
import { useI18n } from '@contexts/I18nContext'
import type { EmailDetail, LabelView, MetaResponse, TemplateView } from '@generated/openapi'
import type { useDraftReview } from '@hooks/useDraftReview'
import type { useInboxActions } from '@hooks/useInboxActions'

export type ReviewCardProps = {
  detail: EmailDetail | null
  meta: MetaResponse | null
  review: ReturnType<typeof useDraftReview>
  actions: ReturnType<typeof useInboxActions>
  labels: LabelView[]
  tones: TemplateView[]
  instructions: TemplateView[]
  onChanged: () => Promise<void>
  onBack: () => void
}

export const ReviewCard = ({
  detail,
  meta,
  review,
  actions,
  labels,
  tones,
  instructions,
  onChanged,
  onBack,
}: ReviewCardProps) => {
  const { t } = useI18n()
  return (
    <Card
      title={t('review.title')}
      className={CARD_FIT}
      scrollBody
      actions={
        <Button variant={ButtonVariant.Outline} size={ButtonSize.Sm} onClick={onBack}>
          <ArrowLeftIcon className="size-4" />
          {t('review.back')}
        </Button>
      }
    >
      <Show when={detail} fallback={<p className={EMPTY_STATE}>{t('review.loading')}</p>}>
        {(current) => (
          <ReviewPanel
            key={current.email.id}
            detail={current}
            meta={meta}
            review={review}
            actions={actions}
            labels={labels}
            tones={tones}
            instructions={instructions}
            onChanged={onChanged}
          />
        )}
      </Show>
    </Card>
  )
}
