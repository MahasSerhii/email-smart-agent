import type { useCrudActions } from '@hooks/useCrudActions'
import type { LevelInput, RuleInput } from '@requests/priority.requests'

export type RuleActions = ReturnType<typeof useCrudActions<RuleInput, Partial<RuleInput>>>
export type LevelActions = ReturnType<typeof useCrudActions<LevelInput, Partial<LevelInput>>>
