'use client'

import {
  useCallback,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react'

import { Button, ButtonSize, ButtonVariant, Input, TEXT_MUTED } from '@design-system'
import { TOOLBAR } from '@design-system/styles/manage.styles'

import { useI18n } from '@contexts/I18nContext'
import { selectMatch } from '@utils/scroll-to-match'
import { findMatches, stepIndex } from '@utils/text-search'

export type SourceTextSearchProps = {
  text: string
  target: RefObject<HTMLTextAreaElement | null>
}

export const SourceTextSearch = ({ text, target }: SourceTextSearchProps) => {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const matches = useMemo(() => findMatches(text, query), [text, query])
  const current = Math.min(index, Math.max(matches.length - 1, 0))
  const changeQuery = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value)
    setIndex(0)
  }, [])
  const show = useCallback(
    (position: number) => {
      const start = matches[position]
      const box = target.current
      if (start === undefined || !box) return
      setIndex(position)
      selectMatch(box, start, query.trim().length)
    },
    [matches, target, query],
  )
  const step = useCallback(
    (direction: 1 | -1) => () => show(stepIndex(current, matches.length, direction)),
    [show, current, matches.length],
  )
  const first = useCallback(() => show(current), [show, current])
  const submit = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== 'Enter') return
      event.preventDefault()
      show(stepIndex(current, matches.length, event.shiftKey ? -1 : 1))
    },
    [show, current, matches.length],
  )
  const hasQuery = query.trim() !== ''
  const found = matches.length > 0

  return (
    <div className={TOOLBAR}>
      <Input
        type="search"
        value={query}
        placeholder={t('sources.editor.find')}
        aria-label={t('sources.editor.find')}
        onChange={changeQuery}
        onKeyDown={submit}
      />
      <Button
        variant={ButtonVariant.Outline}
        size={ButtonSize.Sm}
        disabled={!found}
        onClick={step(-1)}
      >
        {t('sources.editor.findPrevious')}
      </Button>
      <Button
        variant={ButtonVariant.Outline}
        size={ButtonSize.Sm}
        disabled={!found}
        onClick={step(1)}
      >
        {t('sources.editor.findNext')}
      </Button>
      <Button variant={ButtonVariant.Ghost} size={ButtonSize.Sm} disabled={!found} onClick={first}>
        {t('sources.editor.findShow')}
      </Button>
      <span className={TEXT_MUTED} role="status">
        {hasQuery
          ? t('sources.editor.findCount', {
              current: found ? current + 1 : 0,
              total: matches.length,
            })
          : ''}
      </span>
    </div>
  )
}
