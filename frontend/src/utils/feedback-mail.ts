import { FEEDBACK_EMAIL, FEEDBACK_MAX_RATING } from '@constants/app.constants'
import type { FeedbackInput } from '@app-types/feedback.types'

const SUBJECT = 'Email reply agent demo: feedback'

export const buildFeedbackMailto = (feedback: FeedbackInput): string => {
  const lines = [
    feedback.rating ? `Rating: ${feedback.rating}/${FEEDBACK_MAX_RATING}` : '',
    feedback.comment ?? '',
  ].filter(Boolean)
  const body = lines.join('\n\n')
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(body)}`
}
