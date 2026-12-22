import type {
  DraftView,
  EmailDetail,
  EmailSummary,
  LabelView,
  MailboxView,
  MetaResponse,
  OverviewView,
  TemplateView,
  RunStepView,
  ScenarioView,
  RunView,
  ModelsView,
} from '@generated/openapi'

export const META: MetaResponse = {
  toneGuideMaxLength: 200,
  nameMaxLength: 60,
  maxTemplatesPerKind: 20,
  maxMailboxes: 10,
  model: 'fake',
  sendingEnabled: false,
  instructionMaxLength: 500,
  draftMaxLength: 8000,
  maxEmailChars: 20000,
  maxEmails: 50,
  demoEmailCount: 12,
  serverMailboxAvailable: false,
}

export const SUMMARY: EmailSummary = {
  id: 'email-1',
  source: 'paste',
  sender: 'Jana Nováková <jana@example.cz>',
  subject: 'Where is my order ORD-1001?',
  category: 'order_status',
  urgency: 'normal',
  language: 'en',
  injectionSuspected: false,
  receivedAt: '2026-12-10T08:30:00Z',
  runStatus: 'completed',
  draftStatus: 'pending',
  mailboxId: null,
  starred: false,
  spam: false,
  threadStatus: 'open',
  trashedAt: null,
  labelIds: [],
  commentCount: 0,
  attachmentCount: 0,
}

export const CLASSIFY_STEP: RunStepView = {
  seq: 1,
  type: 'llm',
  name: 'classify',
  status: 'ok',
  input: {},
  output: { category: 'order_status' },
  tokens: 120,
  durationMs: 14,
}

export const TOOL_STEP: RunStepView = {
  seq: 2,
  type: 'tool',
  name: 'lookup_order',
  status: 'ok',
  input: { orderId: 'ORD-1001' },
  output: { status: 'shipped' },
  tokens: 0,
  durationMs: 8,
}

export const STEPS: RunStepView[] = [CLASSIFY_STEP, TOOL_STEP]

export const DRAFT: DraftView = {
  id: 'draft-1',
  subject: 'Re: Where is my order ORD-1001?',
  body: 'Your order has shipped.',
  originalBody: 'Your order has shipped.',
  status: 'pending',
  rejectReason: null,
  reviewedAt: null,
}

export const RUN: RunView = {
  id: 'run-1',
  status: 'completed',
  tone: 'Formal',
  instruction: null,
  referenceUrls: [],
  totalTokens: 120,
  costUsd: 0,
  error: null,
  steps: STEPS,
}

export const DETAIL: EmailDetail = {
  email: { ...SUMMARY, body: 'Hello, where is my order ORD-1001?' },
  run: RUN,
  draft: DRAFT,
  audit: [],
  attachments: [],
  outbox: null,
  sourcesUsed: [],
  priority: {
    score: 40,
    level: {
      id: '5f8fad5b-d9cb-469f-a165-70867728950e',
      name: 'High',
      color: 'orange',
      minScore: 40,
    },
    reasons: [
      { ruleId: '3f8fad5b-d9cb-469f-a165-70867728950e', name: 'Urgent words', score: 30 },
      { ruleId: '4f8fad5b-d9cb-469f-a165-70867728950e', name: 'New email', score: 10 },
    ],
  },
}

export const TONES: TemplateView[] = [
  {
    id: 'tone-1',
    kind: 'tone',
    name: 'Friendly',
    content: 'warm and helpful',
    enabled: true,
    isDefault: false,
    triggers: [],
    sourceIds: [],
    toneId: null,
    labelId: null,
    replyText: '',
    replyTextEnabled: false,
  },
  {
    id: 'tone-2',
    kind: 'tone',
    name: 'Formal',
    content: 'polite and precise',
    enabled: true,
    isDefault: true,
    triggers: [],
    sourceIds: [],
    toneId: null,
    labelId: null,
    replyText: '',
    replyTextEnabled: false,
  },
]

export const INSTRUCTIONS: TemplateView[] = [
  {
    id: 'instruction-1',
    kind: 'instruction',
    name: 'Offer a call',
    content: 'Offer a short call.',
    enabled: true,
    isDefault: false,
    triggers: [],
    sourceIds: [],
    toneId: null,
    labelId: null,
    replyText: '',
    replyTextEnabled: false,
  },
]

export const MAILBOXES: MailboxView[] = [
  {
    id: 'mailbox-1',
    name: 'Support',
    enabled: true,
  },
]

export const LABELS: LabelView[] = [
  { id: 'label-1', name: 'VIP', color: 'violet', showInSidebar: true, showInList: true },
]

export const OVERVIEW: OverviewView = {
  total: 8,
  awaitingReview: 3,
  approved: 2,
  rejected: 1,
  escalated: 1,
  processing: 0,
  failed: 1,
  starred: 2,
  spam: 4,
  trashed: 1,
  ignored: 0,
  outbox: 3,
  byCategory: [],
  byUrgency: [],
  byMailbox: [],
  byLabel: [{ labelId: 'label-1', total: 5 }],
}

export const SCENARIOS: ScenarioView[] = [
  {
    id: 'scenario-1',
    name: 'Order lookup',
    kind: 'fetch',
    enabled: true,
    url: 'https://api.example.com/orders?q={subject}',
    authHeader: 'Authorization',
    hasSecret: true,
    categories: ['order_status'],
    urgencies: [],
    languages: [],
    mailboxId: null,
    keyword: '',
  },
]

export const MODELS_VIEW: ModelsView = {
  chatModel: 'qwen2.5:7b',
  visionModel: '',
  available: ['llama3.2-vision', 'qwen2.5:7b', 'mistral:7b'],
  reachable: true,
  embeddingModel: 'bge-m3',
  embeddingState: 'ready',
}
