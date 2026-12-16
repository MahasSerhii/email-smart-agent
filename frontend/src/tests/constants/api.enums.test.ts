import {
  AuditAction,
  DraftStatus,
  EmailCategory,
  AttachmentKind,
  EmailSource,
  MailProvider,
  ScenarioKind,
  RunStatus,
  StepStatus,
  StepType,
  EmailSort,
  EmailStatus,
  EmailView,
  BadgeKey,
  LabelColor,
  Locale,
  OutboxOrigin,
  OutboxStatus,
  SourceKind,
  PriorityRuleKind,
  SortOrder,
  TemplateKind,
  ThreadStatus,
  Urgency,
} from '@constants/api.enums'
import {
  zAuditAction,
  zDraftStatus,
  zEmailCategory,
  zAttachmentKind,
  zEmailSource,
  zMailProvider,
  zScenarioKind,
  zErrorCode,
  zRunStatus,
  zStepStatus,
  zStepType,
  zEmailSort,
  zEmailStatus,
  zEmailView,
  zBadgeKey,
  zLabelColor,
  zLocale,
  zOutboxOrigin,
  zOutboxStatus,
  zSourceKind,
  zPriorityRuleKind,
  zSortOrder,
  zTemplateKind,
  zThreadStatus,
  zUrgency,
} from '@generated/openapi/zod.gen'

const sorted = (values: readonly string[]): string[] => [...values].sort()

describe('frontend enums match the API contract', () => {
  it.each([
    ['BadgeKey', BadgeKey, zBadgeKey.options],
    ['EmailCategory', EmailCategory, zEmailCategory.options],
    ['Urgency', Urgency, zUrgency.options],
    ['RunStatus', RunStatus, zRunStatus.options],
    ['DraftStatus', DraftStatus, zDraftStatus.options],
    ['StepStatus', StepStatus, zStepStatus.options],
    ['StepType', StepType, zStepType.options],
    ['TemplateKind', TemplateKind, zTemplateKind.options],
    ['LabelColor', LabelColor, zLabelColor.options],
    ['EmailView', EmailView, zEmailView.options],
    ['EmailStatus', EmailStatus, zEmailStatus.options],
    ['ThreadStatus', ThreadStatus, zThreadStatus.options],
    ['AuditAction', AuditAction, zAuditAction.options],
    ['OutboxStatus', OutboxStatus, zOutboxStatus.options],
    ['SourceKind', SourceKind, zSourceKind.options],
    ['OutboxOrigin', OutboxOrigin, zOutboxOrigin.options],
    ['PriorityRuleKind', PriorityRuleKind, zPriorityRuleKind.options],
    ['EmailSort', EmailSort, zEmailSort.options],
    ['SortOrder', SortOrder, zSortOrder.options],
    ['Locale', Locale, zLocale.options],
    ['EmailSource', EmailSource, zEmailSource.options],
    ['MailProvider', MailProvider, zMailProvider.options],
    ['ScenarioKind', ScenarioKind, zScenarioKind.options],
    ['AttachmentKind', AttachmentKind, zAttachmentKind.options],
  ])('%s', (_name, localEnum, apiValues) => {
    expect(sorted(Object.values(localEnum))).toEqual(sorted(apiValues))
  })

  it('has a message for every error code the API can return', async () => {
    const { en } = await import('@locales/en')
    zErrorCode.options.forEach((code) => expect(en).toHaveProperty(`error.${code}`))
  })
})
