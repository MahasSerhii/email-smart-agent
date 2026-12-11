import type { ReactNode } from 'react'

import { Show } from '../Show/Show'
import { ROW, STACK_TIGHT, TEXT_ERROR, TEXT_LABEL, TEXT_MUTED } from '../styles'

export type FormFieldProps = {
  id: string
  label: ReactNode
  error?: string
  hint?: ReactNode
  children: ReactNode
}

export const FormField = ({ id, label, error, hint, children }: FormFieldProps) => (
  <div className={STACK_TIGHT}>
    <div className={ROW}>
      <label htmlFor={id} className={TEXT_LABEL}>
        {label}
      </label>
    </div>
    {children}
    <Show when={error}>
      {(message) => (
        <p id={`${id}-error`} role="alert" className={TEXT_ERROR}>
          {message}
        </p>
      )}
    </Show>
    <Show when={hint}>{(text) => <p className={TEXT_MUTED}>{text}</p>}</Show>
  </div>
)
