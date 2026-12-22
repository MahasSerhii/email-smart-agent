import { AlertVariant } from '@design-system'

import type { MessageKey } from '@locales'

import { ReplySource, SendFailure } from './api.enums'

export type ReplySourceNote = {
  variant: AlertVariant
  title: MessageKey
  body: MessageKey
  sentBody: MessageKey
}

export const REPLY_SOURCE_NOTES: Record<ReplySource, ReplySourceNote> = {
  [ReplySource.Fallback]: {
    variant: AlertVariant.Warning,
    title: 'replySource.fallback.title',
    body: 'replySource.fallback.body',
    sentBody: 'replySource.fallback.bodySent',
  },
  [ReplySource.Template]: {
    variant: AlertVariant.Info,
    title: 'replySource.template.title',
    body: 'replySource.template.body',
    sentBody: 'replySource.template.body',
  },
  [ReplySource.ModelWithData]: {
    variant: AlertVariant.Info,
    title: 'replySource.model_with_data.title',
    body: 'replySource.model_with_data.body',
    sentBody: 'replySource.model_with_data.body',
  },
  [ReplySource.Model]: {
    variant: AlertVariant.Info,
    title: 'replySource.model.title',
    body: 'replySource.model.body',
    sentBody: 'replySource.model.bodySent',
  },
}

export const SEND_FAILURE_NOTES: Record<SendFailure, MessageKey> = {
  [SendFailure.OwnAddress]: 'review.sendFailed.own_address',
  [SendFailure.DailyLimit]: 'review.sendFailed.daily_limit',
  [SendFailure.NotConfigured]: 'review.sendFailed.not_configured',
  [SendFailure.Provider]: 'review.sendFailed.provider',
}
