import { z } from 'zod'

import { FEEDBACK_COMMENT_MAX_LENGTH, FEEDBACK_MAX_RATING } from '@constants/app.constants'

export const FeedbackRequestSchema = z
  .object({
    rating: z.number().int().min(1).max(FEEDBACK_MAX_RATING).optional(),
    comment: z.string().trim().max(FEEDBACK_COMMENT_MAX_LENGTH, 'validation.tooLong').default(''),
  })
  .refine((feedback) => feedback.rating !== undefined || feedback.comment.length > 0, {
    message: 'validation.required',
    path: ['comment'],
  })

export type FeedbackInput = z.input<typeof FeedbackRequestSchema>
