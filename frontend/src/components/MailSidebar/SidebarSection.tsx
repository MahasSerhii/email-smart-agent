'use client'

import { useCallback, useId, useState, type ReactNode } from 'react'

import { Button, ButtonSize, ButtonVariant, ChevronDownIcon, Show } from '@design-system'
import {
  SIDEBAR_CHEVRON,
  SIDEBAR_CHEVRON_CLOSED,
  SIDEBAR_SECTION,
  SIDEBAR_TITLE,
} from '@design-system/styles/layout.styles'

import { useI18n } from '@contexts/I18nContext'

export type SidebarSectionProps = {
  title: string
  children: ReactNode
  defaultOpen?: boolean
}

export const SidebarSection = ({ title, children, defaultOpen = true }: SidebarSectionProps) => {
  const { t } = useI18n()
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const bodyId = useId()
  const toggle = useCallback(() => setIsOpen((current) => !current), [])
  return (
    <nav aria-label={title} className={SIDEBAR_SECTION}>
      <Button
        variant={ButtonVariant.Ghost}
        size={ButtonSize.Inline}
        className={SIDEBAR_TITLE}
        aria-expanded={isOpen}
        aria-controls={bodyId}
        aria-label={t(isOpen ? 'sidebar.collapse' : 'sidebar.expand', { title })}
        onClick={toggle}
      >
        <ChevronDownIcon className={`${SIDEBAR_CHEVRON} ${isOpen ? '' : SIDEBAR_CHEVRON_CLOSED}`} />
        <h2>{title}</h2>
      </Button>
      <Show when={isOpen}>
        <div id={bodyId} className={SIDEBAR_SECTION}>
          {children}
        </div>
      </Show>
    </nav>
  )
}
