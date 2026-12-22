'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { Alert, AlertVariant } from '../Alert/Alert'
import { Button } from '../Button/Button'
import { ButtonSize, ButtonVariant } from '../Button/Button.types'
import { cn } from '../utils/cn'
import { CloseIcon } from '../Icons/Icons'
import { Show } from '../Show/Show'
import {
  TOAST_BODY,
  TOAST_DURATION_MS,
  TOAST_ERROR_DURATION_MS,
  TOAST_ITEM,
  TOAST_MAX_VISIBLE,
  TOAST_REGION,
  TOAST_TIMER_BAR,
  TOAST_TIMER_DURATION,
} from '../styles'

export type ToastOptions = {
  variant?: AlertVariant
  sticky?: boolean
  key?: string
}

export type ToastApi = {
  show: (content: ReactNode, options?: ToastOptions) => void
  clear: (variant?: AlertVariant) => void
}

type ToastItem = {
  id: number
  key?: string
  content: ReactNode
  variant: AlertVariant
  duration: number | null
}

const durationFor = (variant: AlertVariant): number =>
  variant === AlertVariant.Danger ? TOAST_ERROR_DURATION_MS : TOAST_DURATION_MS

const ToastContext = createContext<ToastApi | null>(null)

export type ToastProviderProps = {
  children: ReactNode
  closeLabel: string
}

export const ToastProvider = ({ children, closeLabel }: ToastProviderProps) => {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (content: ReactNode, options: ToastOptions = {}) => {
      const variant = options.variant ?? AlertVariant.Success
      const duration = options.sticky ? null : durationFor(variant)
      const id = nextId.current++
      setToasts((current) =>
        [
          ...current.filter((toast) => !options.key || toast.key !== options.key),
          { id, key: options.key, content, variant, duration },
        ].slice(-TOAST_MAX_VISIBLE),
      )
      if (duration !== null)
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), duration),
        )
    },
    [dismiss],
  )

  const clear = useCallback((variant?: AlertVariant) => {
    setToasts((current) => {
      const removed = current.filter((toast) => !variant || toast.variant === variant)
      removed.forEach((toast) => {
        const timer = timers.current.get(toast.id)
        if (timer) clearTimeout(timer)
        timers.current.delete(toast.id)
      })
      return current.filter((toast) => !removed.includes(toast))
    })
  }, [])

  useEffect(() => {
    const active = timers.current
    return () => active.forEach(clearTimeout)
  }, [])

  const api = useMemo<ToastApi>(() => ({ show, clear }), [show, clear])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className={TOAST_REGION} role="status" aria-live="polite">
        {toasts.map((toast) => (
          <Alert key={toast.id} role="presentation" variant={toast.variant} className={TOAST_ITEM}>
            <div className={TOAST_BODY}>{toast.content}</div>
            <Button
              variant={ButtonVariant.Ghost}
              size={ButtonSize.IconSm}
              aria-label={closeLabel}
              onClick={() => dismiss(toast.id)}
            >
              <CloseIcon className="size-4" />
            </Button>
            <Show when={toast.duration}>
              {(duration) => (
                <span
                  aria-hidden="true"
                  className={cn(TOAST_TIMER_BAR, TOAST_TIMER_DURATION[duration])}
                />
              )}
            </Show>
          </Alert>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = (): ToastApi => {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
