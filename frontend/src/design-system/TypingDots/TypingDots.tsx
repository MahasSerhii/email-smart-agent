import { cn } from '../utils/cn'
import { TYPING_DOT, TYPING_DOT_DELAYS, TYPING_DOTS } from '../styles'

export type TypingDotsProps = {
  label: string
}

export const TypingDots = ({ label }: TypingDotsProps) => (
  <span role="status" aria-label={label} title={label} className={TYPING_DOTS}>
    {TYPING_DOT_DELAYS.map((delay) => (
      <span key={delay} aria-hidden="true" className={cn(TYPING_DOT, delay)} />
    ))}
  </span>
)
