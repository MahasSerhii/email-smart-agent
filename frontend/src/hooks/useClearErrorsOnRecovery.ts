import { useEffect, useRef } from 'react'

import { AlertVariant, useToast } from '@design-system'

export const useClearErrorsOnRecovery = (hasError: boolean): void => {
  const toast = useToast()
  const hadError = useRef(false)
  useEffect(() => {
    if (hasError) {
      hadError.current = true
      return
    }
    if (!hadError.current) return
    hadError.current = false
    toast.clear(AlertVariant.Danger)
  }, [hasError, toast])
}
