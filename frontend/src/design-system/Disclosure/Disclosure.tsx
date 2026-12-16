import type { ReactNode } from 'react'

import { DISCLOSURE, DISCLOSURE_BODY, DISCLOSURE_SUMMARY } from '../styles/disclosure.styles'

export type DisclosureProps = {
  title: ReactNode
  children: ReactNode
  defaultOpen?: boolean
}

export const Disclosure = ({ title, children, defaultOpen = false }: DisclosureProps) => (
  <details open={defaultOpen} className={DISCLOSURE}>
    <summary className={DISCLOSURE_SUMMARY}>{title}</summary>
    <div className={DISCLOSURE_BODY}>{children}</div>
  </details>
)
