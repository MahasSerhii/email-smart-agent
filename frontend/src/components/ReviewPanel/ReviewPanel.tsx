'use client'

import { useCallback, useRef, useState } from 'react'

import {
  Badge,
  BadgeVariant,
  DETAIL_GRID,
  Disclosure,
  ROW,
  Show,
  STACK,
  TEXT_MUTED,
  TypingDots,
} from '@design-system'
import { REVIEW_COLUMN, SIDE_PANEL } from '@design-system/styles/email.styles'

import { AttachmentsSection } from '@components/AttachmentsSection/AttachmentsSection'
import { CommentsSection } from '@components/CommentsSection/CommentsSection'
import { ConfirmDialog } from '@components/ConfirmDialog/ConfirmDialog'
import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { ReplyCard } from '@components/ReplyCard/ReplyCard'
import { ReplyNotes } from '@components/ReplyNotes/ReplyNotes'
import { PriorityPanel } from '@components/PriorityPanel/PriorityPanel'
import { DEFAULT_DRAFT_MAX, NO_RUN_OPTIONS } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailDetail, LabelView, MetaResponse, TemplateView } from '@generated/openapi'
import type { useDraftReview } from '@hooks/useDraftReview'
import { useAttachments } from '@hooks/useAttachments'
import { useForwardEmail } from '@hooks/useForwardEmail'
import { useEmailComments } from '@hooks/useEmailComments'
import type { useInboxActions } from '@hooks/useInboxActions'
import { useReplyEmail } from '@hooks/useReplyEmail'
import { useTranslation } from '@hooks/useTranslation'
import type { RunOptions } from '@requests/emails.requests'
import { senderAddress } from '@utils/email-format'
import { replySubject } from '@utils/reply-subject'
import { isRiskyContent } from '@utils/email-content'
import { isDraftOpen, isRunInProgress, needsPerson } from '@utils/run-state'

import { DraftEditor } from './DraftEditor'
import { DraftResult } from './DraftResult'
import { ForwardComposer } from './ForwardComposer'
import { MessageCard } from './MessageCard'
import { MessageToolbar } from './MessageToolbar'
import { ManualReply } from './ManualReply'
import { ReviewHeader } from './ReviewHeader'
import { ReviewNotices } from './ReviewNotices'
import { RunTimeline } from './RunTimeline'
import { SidePanel } from './SidePanel'
import { ThreadPanel } from './ThreadPanel'

export type ReviewPanelProps = {
  detail: EmailDetail
  meta: MetaResponse | null
  review: ReturnType<typeof useDraftReview>
  actions: ReturnType<typeof useInboxActions>
  labels: LabelView[]
  tones: TemplateView[]
  instructions: TemplateView[]
  onChanged: () => Promise<void>
  onBack: () => void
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
  onBack,
}: ReviewPanelProps) => {
  const { t } = useI18n()
  const { email, run, draft } = detail
  const inProgress = isRunInProgress(run?.status ?? email.runStatus)
  const replyNotes = (
    <ReplyNotes
      source={detail.replySource}
      sent={Boolean(detail.outbox)}
      sources={detail.sourcesUsed}
    />
  )
  const { run: approve } = review.approve
  const { run: reject } = review.reject
  const rejectDraft = useCallback(() => reject(null), [reject])
  const comments = useEmailComments(email.id, onChanged)
  const translation = useTranslation(email.id)
  const attachmentActions = useAttachments(email.id, onChanged)
  const forward = useForwardEmail(email.id, onChanged)
  const [isRevealed, setIsRevealed] = useState(false)
  const canReveal = isRiskyContent(email.body, detail.attachments.length)
  const { run: translate } = translation.action
  const { run: trashEmail } = actions.trash
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const openDelete = useCallback(() => setIsDeleteOpen(true), [])
  const closeDelete = useCallback(() => setIsDeleteOpen(false), [])
  const toggleReveal = useCallback(() => setIsRevealed((current) => !current), [])
  const deleteEmail = useCallback(async () => {
    await trashEmail(email.id)
    setIsDeleteOpen(false)
  }, [trashEmail, email.id])
  const replyRef = useRef<HTMLElement>(null)
  const [isReplyOpen, setIsReplyOpen] = useState(false)
  const reply = useCallback(() => {
    setIsReplyOpen(true)
    requestAnimationFrame(() => replyRef.current?.scrollIntoView({ block: 'center' }))
  }, [])
  const closeReply = useCallback(() => setIsReplyOpen(false), [])
  const replyAction = useReplyEmail(email.id, onChanged, closeReply)
  const lastOptions = useRef<RunOptions>(NO_RUN_OPTIONS)
  const { run: rerun } = review.rerun
  const rerunWith = useCallback(
    (options: RunOptions) => {
      lastOptions.current = options
      return rerun(options)
    },
    [rerun],
  )
  const regenerate = useCallback(() => rerun(lastOptions.current), [rerun])
  const generate = useCallback(
    async (options: RunOptions) => {
      await rerunWith(options)
      closeReply()
    },
    [rerunWith, closeReply],
  )

  return (
    <div className={REVIEW_COLUMN}>
      <ReviewHeader email={email} labels={labels} actions={actions} onBack={onBack} />
      <div className={DETAIL_GRID}>
        <div className={REVIEW_COLUMN}>
          <MessageCard
            email={email}
            isHidden={canReveal && !isRevealed}
            isRevealed={isRevealed}
            translation={translation.translation}
            onShowOriginal={translation.clear}
            toolbar={
              <MessageToolbar
                email={email}
                canReveal={canReveal}
                isRevealed={isRevealed}
                isTrashed={email.trashedAt !== null}
                isReplyOpen={isReplyOpen}
                isTranslating={translation.action.isPending}
                isForwardOpen={forward.isOpen}
                onReply={reply}
                onForward={forward.open}
                onTranslate={translate}
                onToggleReveal={toggleReveal}
                onDelete={openDelete}
              />
            }
          />
          <Show when={forward.isOpen}>
            <ForwardComposer
              email={email}
              isPending={forward.action.isPending}
              sendingEnabled={meta?.sendingEnabled ?? false}
              onSend={forward.action.run}
              onClose={forward.close}
            />
          </Show>
          <AttachmentsSection
            attachments={detail.attachments}
            actions={attachmentActions}
            showPreview={!canReveal || isRevealed}
          />
          <ReviewNotices detail={detail} onRetry={regenerate} isRetrying={review.rerun.isPending} />
          <Show when={inProgress}>
            <div className={ROW}>
              <TypingDots label={t('review.running')} />
              <span className={TEXT_MUTED}>{t('review.running')}</span>
            </div>
          </Show>
          <Show when={draft}>
            {(current) => (
              <section className={STACK}>
                <Show
                  when={isDraftOpen(current.status)}
                  fallback={
                    <DraftResult
                      draft={current}
                      outbox={detail.outbox}
                      onChanged={onChanged}
                      notes={replyNotes}
                    />
                  }
                >
                  <ReplyCard
                    notes={replyNotes}
                    toAddress={senderAddress(email.sender)}
                    badges={<Badge variant={BadgeVariant.Warning}>{t('reply.draft')}</Badge>}
                  >
                    <DraftEditor
                      key={current.id}
                      draft={current}
                      maxLength={meta?.draftMaxLength ?? DEFAULT_DRAFT_MAX}
                      onApprove={approve}
                      onSave={review.save}
                      onReject={rejectDraft}
                      onRegenerate={regenerate}
                      isRegenerating={review.rerun.isPending}
                    />
                  </ReplyCard>
                </Show>
              </section>
            )}
          </Show>
          <Show when={isReplyOpen && !inProgress}>
            <section ref={replyRef} className={`${SIDE_PANEL} ${STACK}`}>
              <ManualReply
                address={senderAddress(email.sender)}
                subject={replySubject(email.subject)}
                meta={meta}
                tones={tones}
                instructions={instructions}
                suggested={run?.tone}
                isSending={replyAction.isPending}
                onSend={replyAction.run}
                onGenerate={generate}
                onClose={closeReply}
              />
            </section>
          </Show>
          <Show when={run && run.steps.length > 0}>
            <Disclosure title={t('review.timeline')} defaultOpen={needsPerson(run?.status)}>
              <RunTimeline steps={run?.steps ?? []} />
            </Disclosure>
          </Show>
          <CommentsSection comments={comments} />
          <ErrorNotice error={attachmentActions.error ?? comments.error} />
        </div>
        <aside className={REVIEW_COLUMN}>
          <SidePanel>
            <PriorityPanel priority={detail.priority} />
          </SidePanel>
          <Show when={labels.length > 0}>
            <SidePanel>
              <ThreadPanel email={email} labels={labels} actions={actions} />
            </SidePanel>
          </Show>
        </aside>
      </div>
      <ConfirmDialog
        open={isDeleteOpen}
        title={t('delete.title')}
        message={t('delete.message')}
        confirmLabel={t('review.trash')}
        isPending={actions.trash.isPending}
        onConfirm={deleteEmail}
        onClose={closeDelete}
      />
    </div>
  )
}
