import { useCallback, useMemo, useState } from 'react'

import type { Locale, TranslationView } from '@generated/openapi'
import { translateEmail } from '@requests/comments.requests'

import { useAsyncAction } from './useAsyncAction'

export const useTranslation = (emailId: string) => {
  const [translation, setTranslation] = useState<TranslationView | null>(null)
  const translate = useCallback(
    async (language: Locale) => setTranslation(await translateEmail(emailId, language)),
    [emailId],
  )
  const action = useAsyncAction(translate)
  const clear = useCallback(() => setTranslation(null), [])
  return useMemo(() => ({ translation, action, clear }), [translation, action, clear])
}
