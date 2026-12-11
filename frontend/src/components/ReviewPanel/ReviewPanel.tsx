'use client'

import { useCallback } from 'react'

import { DETAIL_GRID, Hide, ROW, Show, STACK, TEXT_MUTED, TypingDots } from '@design-system'
import { EMAIL_BODY, REVIEW_COLUMN, SECTION_TITLE } from '@design-system/styles/email.styles'
import { TEXT_HEADING } from '@design-system/styles/text.styles'

import { AttachmentsSection } from '@components/AttachmentsSection/AttachmentsSection'
import { CommentsSection } from '@components/CommentsSection/CommentsSection'
import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { EmailActions } from '@components/EmailActions/EmailActions'
import { EmailBadges } from '@components/EmailBadges/EmailBadges'
import { TranslationBox } from '@components/TranslationBox/TranslationBox'
import { DEFAULT_DRAFT_MAX } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailDetail, LabelView, MetaResponse, TemplateView } from '@generated/openapi'
import type { useDraftReview } from '@hooks/useDraftReview'
import { useAttachments } from '@hooks/useAttachments'
import { useEmailComments } from '@hooks/useEmailComments'
import type { useInboxActions } from '@hooks/useInboxActions'
import { useTranslation } from '@hooks/useTranslation'
import { formatDateTime } from '@utils/email-format'
import { isDraftOpen, isRunInProgress } from '@utils/run-state'

import { DraftEditor } from './DraftEditor'
import { DraftResult } from './DraftResult'
import { RerunSection } from './RerunSection'
import { ReviewNotices } from './ReviewNotices'
import { RunTimeline } from './RunTimeline'

export type ReviewPanelProps = {
  detail: EmailDetail
  meta: MetaResponse | null
  review: ReturnType<typeof useDraftReview>
  actions: ReturnType<typeof useInboxActions>
  labels: LabelView[]
  tones: TemplateView[]
  instructions: TemplateView[]
  onChanged: () => Promise<void>
}

export const ReviewPanel = ({
  detail,
  meta,
  review,
  actions,
  labels,
  tones,
  instructions,
  onChanged,
}: ReviewPanelProps) => {
  const { t, locale } = useI18n()
  const { email, run, draft } = detail
  const inProgress = isRunInProgress(run?.status ?? email.runStatus)
  const { run: approve } = review.approve
  const { run: reject } = review.reject
  const rejectDraft = useCallback(() => reject(null), [reject])
  const comments = useEmailComments(email.id, onChanged)
  const translation = useTranslation(email.id)
  const attachmentActions = useAttachments(email.id, onChanged)

  return (
    <div className={REVIEW_COLUMN}>
      <header className={STACK}>
        <h3 className={TEXT_HEADING}>{email.subject}</h3>
        <p className={TEXT_MUTED}>
          {email.sender} · {formatDateTime(email.receivedAt, locale)}
        </p>
        <EmailBadges
          category={email.category}
          urgency={email.urgency}
          language={email.language}
          injectionSuspected={email.injectionSuspected}
          runStatus={email.runStatus}
          draftStatus={email.draftStatus}
        />
      </header>
      <div className={DETAIL_GRID}>
        <div className={REVIEW_COLUMN}>
          <div className={EMAIL_BODY}>{email.body}</div>
          <TranslationBox state={translation} />
          <AttachmentsSection attachments={detail.attachments} actions={attachmentActions} />
          <ReviewNotices detail={detail} />
          <Show when={inProgress}>
            <div className={ROW}>
              <TypingDots label={t('review.running')} />
              <span className={TEXT_MUTED}>{t('review.running')}</span>
            </div>
          </Show>
          <Show when={run && run.steps.length > 0}>
            <section className={STACK}>
              <h4 className={SECTION_TITLE}>{t('review.timeline')}</h4>
              <RunTimeline steps={run?.steps ?? []} />
            </section>
          </Show>
          <Show when={draft}>
            {(current) => (
              <section className={STACK}>
                <h4 className={SECTION_TITLE}>{t('review.draftTitle')}</h4>
                <Show
                  when={isDraftOpen(current.status)}
                  fallback={
                    <DraftResult draft={current} sendingEnabled={meta?.sendingEnabled ?? false} />
                  }
                >
                  <DraftEditor
                    key={current.id}
                    draft={current}
                    maxLength={meta?.draftMaxLength ?? DEFAULT_DRAFT_MAX}
                    onApprove={approve}
                    onReject={rejectDraft}
                  />
                </Show>
              </section>
            )}
          </Show>
          <CommentsSection comments={comments} />
          <ErrorNotice error={attachmentActions.error ?? comments.error} />
        </div>
        <aside className={REVIEW_COLUMN}>
          <EmailActions email={email} labels={labels} actions={actions} />
          <Hide when={inProgress}>
            <RerunSection
              meta={meta}
              tones={tones}
              instructions={instructions}
              suggested={run?.tone}
              onRerun={review.rerun.run}
            />
          </Hide>
        </aside>
      </div>
    </div>
  )
}
