import { useCallback, useEffect, useMemo, useState } from 'react'

import { API_ROUTES } from '@constants/api.constants'
import { API_URL, BACKEND_CHECK_INTERVAL_MS } from '@constants/app.constants'

import { useInterval } from './useInterval'

export const useBackendHealth = () => {
  const [isReachable, setIsReachable] = useState(true)
  const [isChecking, setIsChecking] = useState(false)
  const check = useCallback(async () => {
    setIsChecking(true)
    try {
      const response = await fetch(`${API_URL}${API_ROUTES.health}`, { cache: 'no-store' })
      setIsReachable(response.ok)
    } catch {
      setIsReachable(false)
    } finally {
      setIsChecking(false)
    }
  }, [])
  useEffect(() => {
    void check()
  }, [check])
  useInterval(() => void check(), BACKEND_CHECK_INTERVAL_MS, true)
  return useMemo(() => ({ isReachable, isChecking, check }), [isReachable, isChecking, check])
}
