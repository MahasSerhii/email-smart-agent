import { useCallback } from 'react'

import { useToast } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import { replyToEmail, type ReplyInput } from '@requests/emails.requests'

import { useAsyncAction } from './useAsyncAction'

export const useReplyEmail = (
  emailId: string,
  onChanged: () => Promise<void>,
  onSent: () => void,
) => {
  const { t } = useI18n()
  const toast = useToast()
  const reply = useCallback(
    async (input: ReplyInput) => {
      const item = await replyToEmail(emailId, input)
      await onChanged()
      onSent()
      toast.show(
        t(item.sentAt ? 'reply.manual.sent' : 'reply.manual.saved', { address: input.toAddress }),
      )
    },
    [emailId, onChanged, onSent, toast, t],
  )
  return useAsyncAction(reply)
}
