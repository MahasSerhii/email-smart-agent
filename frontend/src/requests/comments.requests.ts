import { API_ROUTES } from '@constants/api.constants'
import type { CommentList, CommentView, Locale, TranslationView } from '@generated/openapi'
import { zCommentList, zCommentView, zTranslationView } from '@generated/openapi/zod.gen'

import { get, patch, post, remove } from './http'

export const fetchComments = (emailId: string, signal?: AbortSignal): Promise<CommentList> =>
  get(API_ROUTES.emailComments(emailId), zCommentList, { signal })

export const addComment = (emailId: string, body: string): Promise<CommentView> =>
  post(API_ROUTES.emailComments(emailId), zCommentView, { body })

export const editComment = (id: string, body: string): Promise<CommentView> =>
  patch(API_ROUTES.comment(id), zCommentView, { body })

export const deleteComment = (id: string): Promise<void> => remove(API_ROUTES.comment(id))

export const translateEmail = (emailId: string, language: Locale): Promise<TranslationView> =>
  post(API_ROUTES.emailTranslate(emailId), zTranslationView, { language })
