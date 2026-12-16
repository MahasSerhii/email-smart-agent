import { cn } from '../utils/cn'

const SPINNER_CLASSES =
  'inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent'

export type SpinnerProps = { className?: string }

export const Spinner = ({ className }: SpinnerProps) => (
  <span aria-hidden="true" className={cn(SPINNER_CLASSES, className)} />
)
