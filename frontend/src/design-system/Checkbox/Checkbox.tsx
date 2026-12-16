import { useCallback, useEffect, useRef, type ChangeEvent } from 'react'

import { cn } from '../utils/cn'
import { CHECKBOX, FOCUS_RING } from '../styles'

export type CheckboxProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  indeterminate?: boolean
  disabled?: boolean
  className?: string
}

export const Checkbox = ({
  checked,
  onChange,
  label,
  indeterminate = false,
  disabled,
  className,
}: CheckboxProps) => {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked
  }, [indeterminate, checked])
  const change = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.checked),
    [onChange],
  )
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={label}
      onChange={change}
      className={cn(CHECKBOX, ...FOCUS_RING, className)}
    />
  )
}
