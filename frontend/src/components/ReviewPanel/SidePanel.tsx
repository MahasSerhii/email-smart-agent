import type { ReactNode } from 'react'

import { SIDE_PANEL } from '@design-system/styles/email.styles'

export type SidePanelProps = { children: ReactNode }

export const SidePanel = ({ children }: SidePanelProps) => (
  <div className={SIDE_PANEL}>{children}</div>
)
