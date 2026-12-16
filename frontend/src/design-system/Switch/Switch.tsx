import { useId, type ReactNode } from 'react'

import { cn } from '../utils/cn'
import {
  CLICKABLE,
  DISABLED_STATE,
  FOCUS_RING,
  SWITCH_LABEL,
  SWITCH_THUMB,
  SWITCH_THUMB_OFF,
  SWITCH_THUMB_ON,
  SWITCH_TEXT,
  SWITCH_TRACK,
  SWITCH_TRACK_OFF,
  SWITCH_TRACK_ON,
} from '../styles'

export type SwitchProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  children: ReactNode
  disabled?: boolean
  title?: string
}

export const Switch = ({ checked, onChange, children, disabled, title }: SwitchProps) => {
  const labelId = useId()
  return (
    <span className={SWITCH_LABEL} title={title}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          SWITCH_TRACK,
          checked ? SWITCH_TRACK_ON : SWITCH_TRACK_OFF,
          CLICKABLE,
          FOCUS_RING,
          DISABLED_STATE,
        )}
      >
        <span className={cn(SWITCH_THUMB, checked ? SWITCH_THUMB_ON : SWITCH_THUMB_OFF)} />
      </button>
      <span id={labelId} className={SWITCH_TEXT}>
        {children}
      </span>
    </span>
  )
}
