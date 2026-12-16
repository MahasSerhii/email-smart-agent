'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { Button, ButtonSize, ButtonVariant, Show, TagIcon } from '@design-system'
import { BADGE_PICKER_MENU, BADGE_PICKER_ROOT } from '@design-system/styles/reply.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { LabelBadge } from '@components/LabelBadge/LabelBadge'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'

const ESCAPE_KEY = 'Escape'

export type EmailBadgePickerProps = {
  email: EmailSummary
  labels: LabelView[]
  actions: ReturnType<typeof useInboxActions>
}

export const EmailBadgePicker = ({ email, labels, actions }: EmailBadgePickerProps) => {
  const { t } = useI18n()
  const { flag } = actions
  const [isOpen, setIsOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggleMenu = useCallback(() => setIsOpen((open) => !open), [])
  const toggleLabel = useCallback(
    (labelId: string) => {
      const next = email.labelIds.includes(labelId)
        ? email.labelIds.filter((id) => id !== labelId)
        : [...email.labelIds, labelId]
      return flag.run(email.id, { labelIds: next })
    },
    [flag, email.id, email.labelIds],
  )

  useEffect(() => {
    if (!isOpen) return undefined
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target)) return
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

  return (
    <div ref={root} className={BADGE_PICKER_ROOT}>
      <Button
        variant={ButtonVariant.Outline}
        size={ButtonSize.Sm}
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={toggleMenu}
      >
        <TagIcon className="size-4" />
        {t('badge.set')}
      </Button>
      <Show when={isOpen}>
        <div role="group" aria-label={t('badge.set')} className={BADGE_PICKER_MENU}>
          <Show when={labels.length === 0}>
            <p className={TEXT_MUTED}>{t('badge.none')}</p>
          </Show>
          {labels.map((label) => (
            <LabelBadge
              key={label.id}
              label={label}
              selected={email.labelIds.includes(label.id)}
              onClick={toggleLabel}
            />
          ))}
        </div>
      </Show>
    </div>
  )
}
