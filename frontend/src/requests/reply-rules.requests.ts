import { API_ROUTES } from '@constants/api.constants'
import type { ReplyRulesView } from '@generated/openapi'
import { zReplyRulesView } from '@generated/openapi/zod.gen'

import { get, put } from './http'

export const fetchReplyRules = (signal?: AbortSignal): Promise<ReplyRulesView> =>
  get(API_ROUTES.replyRules, zReplyRulesView, { signal })

export const saveReplyRules = (rules: ReplyRulesView): Promise<ReplyRulesView> =>
  put(API_ROUTES.replyRules, zReplyRulesView, rules)
