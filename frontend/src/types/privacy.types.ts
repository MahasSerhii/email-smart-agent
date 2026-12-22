import type { MessageKey } from '@locales'

export enum PrivacySection {
  Local = 'local',
  Shared = 'shared',
  Agent = 'agent',
  None = 'none',
  Control = 'control',
  Demo = 'demo',
  Feedback = 'feedback',
  Contact = 'contact',
}

export const PRIVACY_SECTIONS: Record<PrivacySection, { title: MessageKey; body: MessageKey }> = {
  [PrivacySection.Local]: { title: 'privacy.local.title', body: 'privacy.local.body' },
  [PrivacySection.Shared]: { title: 'privacy.shared.title', body: 'privacy.shared.body' },
  [PrivacySection.Agent]: { title: 'privacy.agent.title', body: 'privacy.agent.body' },
  [PrivacySection.None]: { title: 'privacy.none.title', body: 'privacy.none.body' },
  [PrivacySection.Control]: { title: 'privacy.control.title', body: 'privacy.control.body' },
  [PrivacySection.Demo]: { title: 'privacy.demo.title', body: 'privacy.demo.body' },
  [PrivacySection.Feedback]: { title: 'privacy.feedback.title', body: 'privacy.feedback.body' },
  [PrivacySection.Contact]: { title: 'privacy.contact.title', body: 'privacy.contact.body' },
}
