'use client'

import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react'

import { cn, Show, Textarea } from '@design-system'
import {
  REFERENCE_MENU,
  REFERENCE_OPTION,
  REFERENCE_OPTION_ACTIVE,
} from '@design-system/styles/reply.styles'

import { ReferenceMarker } from '@constants/api.enums'
import { useI18n } from '@contexts/I18nContext'
import { filterNames, findReferenceQuery, insertReference } from '@utils/reference-query'

export type ReferenceTextareaProps = {
  id: string
  value: string
  maxLength: number
  rows: number
  sources: readonly string[]
  tones: readonly string[]
  onChange: (value: string) => void
}

export const ReferenceTextarea = ({
  id,
  value,
  maxLength,
  rows,
  sources,
  tones,
  onChange,
}: ReferenceTextareaProps) => {
  const { t } = useI18n()
  const field = useRef<HTMLTextAreaElement>(null)
  const pendingCaret = useRef<number | null>(null)
  const [caret, setCaret] = useState(0)
  const [active, setActive] = useState(0)
  const [dismissedAt, setDismissedAt] = useState<number | null>(null)
  const found = useMemo(() => findReferenceQuery(value, caret), [value, caret])
  const options = useMemo(() => {
    if (!found || found.start === dismissedAt) return []
    const names = found.marker === ReferenceMarker.Source ? sources : tones
    return filterNames(names, found.query)
  }, [found, dismissedAt, sources, tones])
  const current = Math.min(active, Math.max(options.length - 1, 0))

  useLayoutEffect(() => {
    if (pendingCaret.current === null) return
    field.current?.focus()
    field.current?.setSelectionRange(pendingCaret.current, pendingCaret.current)
    pendingCaret.current = null
  }, [value])
  const sync = useCallback(() => setCaret(field.current?.selectionStart ?? 0), [])
  const change = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      onChange(event.target.value)
      setCaret(event.target.selectionStart)
      setActive(0)
      setDismissedAt(null)
    },
    [onChange],
  )
  const choose = useCallback(
    (name: string) => {
      if (!found) return
      const result = insertReference(value, found, caret, name)
      onChange(result.text)
      setCaret(result.caret)
      pendingCaret.current = result.caret
    },
    [found, value, caret, onChange],
  )
  const pick = useCallback((name: string) => () => choose(name), [choose])
  const keep = useCallback((event: React.MouseEvent) => event.preventDefault(), [])
  const keyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (options.length === 0 || !found) return
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const step = event.key === 'ArrowDown' ? 1 : options.length - 1
        setActive((current + step) % options.length)
      } else if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault()
        const name = options[current]
        if (name) choose(name)
      } else if (event.key === 'Escape') {
        event.preventDefault()
        setDismissedAt(found.start)
      }
    },
    [options, found, current, choose],
  )

  return (
    <div className="relative">
      <Textarea
        ref={field}
        id={id}
        rows={rows}
        value={value}
        maxLength={maxLength}
        onChange={change}
        onKeyDown={keyDown}
        onKeyUp={sync}
        onClick={sync}
      />
      <Show when={options.length > 0 && found}>
        {(open) => (
          <div
            role="listbox"
            aria-label={t(
              open.marker === ReferenceMarker.Source ? 'references.sources' : 'references.tones',
            )}
            className={REFERENCE_MENU}
          >
            {options.map((name, index) => (
              <button
                key={name}
                type="button"
                role="option"
                aria-selected={index === current}
                className={cn(REFERENCE_OPTION, index === current && REFERENCE_OPTION_ACTIVE)}
                onMouseDown={keep}
                onClick={pick(name)}
              >
                <span className="text-muted-foreground">{open.marker}</span>
                {name}
              </button>
            ))}
          </div>
        )}
      </Show>
    </div>
  )
}
