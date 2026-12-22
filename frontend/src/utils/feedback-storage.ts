import { z } from 'zod'

import { FEEDBACK_STORAGE_KEY } from '@constants/app.constants'
import { orElse } from '@utils/safe-storage'

const StoredFeedbackSchema = z.object({
  lastPromptAt: z.number(),
  neverShow: z.boolean(),
})

export type FeedbackState = z.infer<typeof StoredFeedbackSchema>

export const readFeedbackState = (now: number): FeedbackState => {
  const raw = orElse<unknown>(null, () =>
    JSON.parse(window.localStorage.getItem(FEEDBACK_STORAGE_KEY) ?? 'null'),
  )
  const parsed = StoredFeedbackSchema.safeParse(raw)
  return parsed.success ? parsed.data : { lastPromptAt: now, neverShow: false }
}

export const writeFeedbackState = (state: FeedbackState): void =>
  orElse(undefined, () => window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(state)))
