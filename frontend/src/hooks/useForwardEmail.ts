import { useCallback, useMemo, useState } from 'react'

import { useToast } from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import { forwardEmail, type ForwardInput } from '@requests/emails.requests'

import { useAsyncAction } from './useAsyncAction'

export const useForwardEmail = (emailId: string, onChanged: () => Promise<void>) => {
  const { t } = useI18n()
  const toast = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  const forward = useCallback(
    async (input: ForwardInput) => {
      const item = await forwardEmail(emailId, input)
      await onChanged()
      setIsOpen(false)
      toast.show(t(item.sentAt ? 'forward.sent' : 'forward.done', { address: input.toAddress }))
    },
    [emailId, onChanged, toast, t],
  )
  const action = useAsyncAction(forward)
  return useMemo(() => ({ isOpen, open, close, action }), [isOpen, open, close, action])
}
