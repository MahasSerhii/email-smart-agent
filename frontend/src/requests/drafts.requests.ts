import { API_ROUTES } from '@constants/api.constants'
import type { ReviewResult } from '@generated/openapi'
import { zReviewResult } from '@generated/openapi/zod.gen'

import { post } from './http'

export const approveDraft = (id: string, body: string | null): Promise<ReviewResult> =>
  post(API_ROUTES.draftApprove(id), zReviewResult, { body })

export const rejectDraft = (id: string, reason: string | null): Promise<ReviewResult> =>
  post(API_ROUTES.draftReject(id), zReviewResult, { reason })
