export const SESSION_HEADER = 'x-session-id'

const ROUTE_PREFIX = '/api'

export const API_ROUTES = {
  emails: `${ROUTE_PREFIX}/emails`,
  emailsUpload: `${ROUTE_PREFIX}/emails/upload`,
  emailsCompose: `${ROUTE_PREFIX}/emails/compose`,
  emailAttachments: (id: string) => `${ROUTE_PREFIX}/emails/${id}/attachments`,
  attachment: (id: string) => `${ROUTE_PREFIX}/attachments/${id}`,
  emailsDemo: `${ROUTE_PREFIX}/emails/demo`,
  email: (id: string) => `${ROUTE_PREFIX}/emails/${id}`,
  emailRerun: (id: string) => `${ROUTE_PREFIX}/emails/${id}/rerun`,
  emailTrash: (id: string) => `${ROUTE_PREFIX}/emails/${id}/trash`,
  emailRestore: (id: string) => `${ROUTE_PREFIX}/emails/${id}/restore`,
  emailsEmptyTrash: `${ROUTE_PREFIX}/emails/empty-trash`,
  emailComments: (id: string) => `${ROUTE_PREFIX}/emails/${id}/comments`,
  emailTranslate: (id: string) => `${ROUTE_PREFIX}/emails/${id}/translate`,
  comment: (id: string) => `${ROUTE_PREFIX}/comments/${id}`,
  templates: `${ROUTE_PREFIX}/templates`,
  templateDefault: (id: string) => `${ROUTE_PREFIX}/templates/${id}/default`,
  template: (id: string) => `${ROUTE_PREFIX}/templates/${id}`,
  mailboxes: `${ROUTE_PREFIX}/mailboxes`,
  scenarios: `${ROUTE_PREFIX}/scenarios`,
  scenario: (id: string) => `${ROUTE_PREFIX}/scenarios/${id}`,
  scenarioTest: (id: string) => `${ROUTE_PREFIX}/scenarios/${id}/test`,
  mailboxConnectionTest: (id: string) => `${ROUTE_PREFIX}/mailboxes/${id}/connection/test`,
  mailboxSync: (id: string) => `${ROUTE_PREFIX}/mailboxes/${id}/sync`,
  labels: `${ROUTE_PREFIX}/labels`,
  label: (id: string) => `${ROUTE_PREFIX}/labels/${id}`,
  overview: `${ROUTE_PREFIX}/overview`,
  draftApprove: (id: string) => `${ROUTE_PREFIX}/drafts/${id}/approve`,
  draftReject: (id: string) => `${ROUTE_PREFIX}/drafts/${id}/reject`,
  outbox: `${ROUTE_PREFIX}/outbox`,
  meta: `${ROUTE_PREFIX}/meta`,
  usage: `${ROUTE_PREFIX}/usage`,
  voiceTranscribe: `${ROUTE_PREFIX}/voice/transcribe`,
} as const
export const MAX_AUDIO_SECONDS = 30
