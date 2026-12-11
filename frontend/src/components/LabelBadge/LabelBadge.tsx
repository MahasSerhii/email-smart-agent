'use client'

import { useCallback } from 'react'

import { Badge } from '@design-system'
import { LABEL_COLOR_CLASSES, LABEL_SELECTED_RING } from '@design-system/styles/label.styles'

import type { LabelView } from '@generated/openapi'

export type LabelBadgeProps = {
  label: LabelView
  selected?: boolean
  onClick?: (id: string) => void
}

export const LabelBadge = ({ label, selected = false, onClick }: LabelBadgeProps) => {
  const click = useCallback(() => onClick?.(label.id), [onClick, label.id])
  const className = `${LABEL_COLOR_CLASSES[label.color]} ${selected ? LABEL_SELECTED_RING : ''}`
  if (!onClick) return <Badge className={className}>{label.name}</Badge>
  return (
    <button type="button" aria-pressed={selected} onClick={click} className="cursor-pointer">
      <Badge className={className}>{label.name}</Badge>
    </button>
  )
}
