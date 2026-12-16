import { Badge } from '@design-system'
import { LABEL_COLOR_CLASSES } from '@design-system/styles/label.styles'

import type { PriorityLevelView } from '@generated/openapi'

export type PriorityBadgeProps = { level: Pick<PriorityLevelView, 'name' | 'color'> }

export const PriorityBadge = ({ level }: PriorityBadgeProps) => (
  <Badge className={LABEL_COLOR_CLASSES[level.color]}>{level.name}</Badge>
)
