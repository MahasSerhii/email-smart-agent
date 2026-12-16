'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

export type MailActivity = {
  isFetching: boolean
  track: <T>(work: Promise<T>) => Promise<T>
}

const IDLE: MailActivity = { isFetching: false, track: (work) => work }

const MailActivityContext = createContext<MailActivity>(IDLE)

export const MailActivityProvider = ({ children }: { children: ReactNode }) => {
  const [running, setRunning] = useState(0)
  const track = useCallback(async <T,>(work: Promise<T>): Promise<T> => {
    setRunning((count) => count + 1)
    try {
      return await work
    } finally {
      setRunning((count) => count - 1)
    }
  }, [])
  const value = useMemo(() => ({ isFetching: running > 0, track }), [running, track])
  return <MailActivityContext.Provider value={value}>{children}</MailActivityContext.Provider>
}

export const useMailActivity = (): MailActivity => useContext(MailActivityContext)
