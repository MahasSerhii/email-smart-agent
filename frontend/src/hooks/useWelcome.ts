import { useCallback, useMemo, useState } from 'react'

import { isWelcomeDone, markWelcomeDone } from '@utils/welcome-flag'

export const useWelcome = (isEmptyStart: boolean) => {
  const [answered, setAnswered] = useState(false)
  const dismiss = useCallback(() => {
    markWelcomeDone()
    setAnswered(true)
  }, [])
  const isOpen = isEmptyStart && !answered && !isWelcomeDone()
  return useMemo(() => ({ isOpen, dismiss }), [isOpen, dismiss])
}
