'use client'

import { useCallback } from 'react'

import { Show } from '@design-system'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

export type CheckboxOption<Value extends string> = { value: Value; label: string }

export type CheckboxGroupProps<Value extends string> = {
  legend: string
  hint?: string
  options: CheckboxOption<Value>[]
  selected: Value[]
  onChange: (next: Value[]) => void
}

export const CheckboxGroup = <Value extends string>({
  legend,
  hint,
  options,
  selected,
  onChange,
}: CheckboxGroupProps<Value>) => {
  const toggle = useCallback(
    (value: Value) => () =>
      onChange(
        selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value],
      ),
    [onChange, selected],
  )
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {options.map((option) => (
          <label key={option.value} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={toggle(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      <Show when={hint}>{(text) => <span className={TEXT_MUTED}>{text}</span>}</Show>
    </fieldset>
  )
}
