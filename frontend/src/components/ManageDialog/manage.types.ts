import type { LabelInput } from '@requests/labels.requests'
import type { ScenarioInput } from '@requests/scenarios.requests'
import type { NewTemplate, TemplateChanges } from '@requests/templates.requests'
import type { useCrudActions } from '@hooks/useCrudActions'

export type TemplateActions = ReturnType<typeof useCrudActions<NewTemplate, TemplateChanges>>
export type LabelActions = ReturnType<typeof useCrudActions<LabelInput, Partial<LabelInput>>>

export type ScenarioActions = ReturnType<typeof useCrudActions<ScenarioInput, ScenarioInput>>

export const NEW_ITEM_ID = 'new'
