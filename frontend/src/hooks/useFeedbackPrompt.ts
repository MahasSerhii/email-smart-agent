import { useCallback, useEffect, useRef, useState } from 'react'

import { FEEDBACK_INTERVAL_MS, FEEDBACK_RETRY_MS } from '@constants/app.constants'

import { readFeedbackState, writeFeedbackState } from '@utils/feedback-storage'

const isAnotherDialogOpen = (): boolean => document.querySelector('[role="dialog"]') !== null

export const useFeedbackPrompt = (isBusy: boolean) => {
  const [isOpen, setIsOpen] = useState(false)
  const busy = useRef(isBusy)
  busy.current = isBusy
  const schedule = useRef<() => void>(() => undefined)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const arm = () => {
      clearTimeout(timer)
      const state = readFeedbackState(Date.now())
      writeFeedbackState(state)
      if (state.neverShow) return
      const wait = Math.max(0, state.lastPromptAt + FEEDBACK_INTERVAL_MS - Date.now())
      timer = setTimeout(() => {
        if (busy.current || isAnotherDialogOpen()) {
          timer = setTimeout(arm, FEEDBACK_RETRY_MS)
          return
        }
        writeFeedbackState({ ...readFeedbackState(Date.now()), lastPromptAt: Date.now() })
        setIsOpen(true)
      }, wait)
    }
    schedule.current = arm
    arm()
    return () => clearTimeout(timer)
  }, [])

  const dismiss = useCallback((neverShow: boolean) => {
    const state = readFeedbackState(Date.now())
    writeFeedbackState({ lastPromptAt: Date.now(), neverShow: state.neverShow || neverShow })
    setIsOpen(false)
    schedule.current()
  }, [])

  const markSent = useCallback(() => {
    writeFeedbackState({ lastPromptAt: Date.now(), neverShow: true })
  }, [])

  return { isOpen, dismiss, markSent }
}
