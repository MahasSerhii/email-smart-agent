export const TOAST_REGION =
  'pointer-events-none fixed bottom-0 right-0 z-50 flex w-full max-w-sm flex-col gap-2 p-4'
export const TOAST_ITEM =
  'pointer-events-auto relative flex items-start gap-2 overflow-hidden bg-card text-card-foreground shadow-lg animate-toast-in'
export const TOAST_BODY = 'min-w-0 flex-1 break-words'
export const TOAST_DURATION_MS = 4000
export const TOAST_ERROR_DURATION_MS = 10000
export const TOAST_TIMER_BAR =
  'absolute inset-x-0 bottom-0 h-1 origin-left rounded-b-md bg-current opacity-30 animate-toast-timer'
export const TOAST_MAX_VISIBLE = 4

export const TOAST_TIMER_DURATION: Record<number, string> = {
  [TOAST_DURATION_MS]: '[animation-duration:4000ms]',
  [TOAST_ERROR_DURATION_MS]: '[animation-duration:10000ms]',
}
