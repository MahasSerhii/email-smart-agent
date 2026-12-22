'use client'

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { ChevronDownIcon } from '../Icons/Icons'
import { Show } from '../Show/Show'
import {
  DROPDOWN_BADGE,
  DROPDOWN_CHEVRON,
  DROPDOWN_ITEM,
  DROPDOWN_ITEM_ACTIVE,
  DROPDOWN_MENU,
  DROPDOWN_ROOT,
  DROPDOWN_TRIGGER,
} from '../styles/dropdown.styles'
import { cn } from '../utils/cn'

const ESCAPE_KEY = 'Escape'

export type DropdownOption = {
  value: string
  label: string
  badge: string
}

export type DropdownMenuProps = {
  label: string
  title?: string
  value: string
  options: DropdownOption[]
  onChange: (value: string) => void
  icon?: ReactNode
}

export const DropdownMenu = ({
  label,
  title,
  value,
  options,
  onChange,
  icon,
}: DropdownMenuProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const toggle = useCallback(() => setIsOpen((open) => !open), [])
  const current = options.find((option) => option.value === value)

  useEffect(() => {
    if (!isOpen) return undefined
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return
      setIsOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY) setIsOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  const choose = useCallback(
    (next: string) => {
      setIsOpen(false)
      if (next !== value) onChange(next)
    },
    [onChange, value],
  )

  return (
    <div ref={rootRef} className={DROPDOWN_ROOT}>
      <button
        type="button"
        className={DROPDOWN_TRIGGER}
        aria-label={current?.badge ? `${current.badge} ${label}` : label}
        title={title ?? label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={toggle}
      >
        {icon}
        <span>{current?.badge}</span>
        <ChevronDownIcon className={cn(DROPDOWN_CHEVRON, isOpen && 'rotate-180')} />
      </button>
      <Show when={isOpen}>
        <ul id={menuId} role="menu" className={DROPDOWN_MENU}>
          {options.map((option) => {
            const isActive = option.value === value
            return (
              <li key={option.value} role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  className={cn(DROPDOWN_ITEM, isActive && DROPDOWN_ITEM_ACTIVE)}
                  onClick={() => choose(option.value)}
                >
                  <b className={DROPDOWN_BADGE}>{option.badge}</b>
                  {option.label}
                </button>
              </li>
            )
          })}
        </ul>
      </Show>
    </div>
  )
}
