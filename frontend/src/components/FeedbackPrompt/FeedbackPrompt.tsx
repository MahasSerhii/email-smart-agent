'use client'

import { useCallback, useState } from 'react'

import type { FeedbackInput } from '@app-types/feedback.types'

import { FeedbackModal } from '@components/FeedbackModal/FeedbackModal'
import { buildFeedbackMailto } from '@utils/feedback-mail'
import { useFeedbackPrompt } from '@hooks/useFeedbackPrompt'

export type FeedbackPromptProps = {
  isBusy: boolean
}

export const FeedbackPrompt = ({ isBusy }: FeedbackPromptProps) => {
  const { isOpen, dismiss, markSent } = useFeedbackPrompt(isBusy)
  const [isSent, setIsSent] = useState(false)

  const send = useCallback(
    (feedback: FeedbackInput) => {
      window.location.href = buildFeedbackMailto(feedback)
      markSent()
      setIsSent(true)
    },
    [markSent],
  )

  const close = useCallback(
    (neverShow: boolean) => {
      dismiss(neverShow)
      setIsSent(false)
    },
    [dismiss],
  )

  return <FeedbackModal open={isOpen} isSent={isSent} onSend={send} onClose={close} />
}
