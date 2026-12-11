import type { ScenarioView } from '@generated/openapi'
import type { ScenarioInput } from '@requests/scenarios.requests'

export const toScenarioInput = (item: ScenarioView): ScenarioInput => ({
  name: item.name,
  kind: item.kind,
  enabled: item.enabled,
  url: item.url,
  authHeader: item.authHeader,
  authSecret: null,
  categories: item.categories,
  urgencies: item.urgencies,
  languages: item.languages,
  mailboxId: item.mailboxId,
  keyword: item.keyword,
})
