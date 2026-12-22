import { API_ROUTES } from '@constants/api.constants'
import type { DraftView, ReviewResult } from '@generated/openapi'
import { zDraftView, zReviewResult } from '@generated/openapi/zod.gen'

import { post, put } from './http'

export const approveDraft = (id: string, body: string | null): Promise<ReviewResult> =>
  post(API_ROUTES.draftApprove(id), zReviewResult, { body })

export const rejectDraft = (id: string, reason: string | null): Promise<ReviewResult> =>
  post(API_ROUTES.draftReject(id), zReviewResult, { reason })

export const saveDraftBody = (id: string, body: string): Promise<DraftView> =>
  put(API_ROUTES.draftBody(id), zDraftView, { body })
