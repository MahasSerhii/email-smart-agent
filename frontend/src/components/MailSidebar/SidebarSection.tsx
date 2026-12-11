import type { ReactNode } from 'react'

import { SIDEBAR_SECTION, SIDEBAR_TITLE } from '@design-system/styles/layout.styles'

export type SidebarSectionProps = {
  title: string
  children: ReactNode
}

export const SidebarSection = ({ title, children }: SidebarSectionProps) => (
  <nav aria-label={title} className={SIDEBAR_SECTION}>
    <h2 className={SIDEBAR_TITLE}>{title}</h2>
    {children}
  </nav>
)
