export enum Locale {
  En = 'en',
  Uk = 'uk',
  Cs = 'cs',
  De = 'de',
}

export enum EmailCategory {
  OrderStatus = 'order_status',
  Scheduling = 'scheduling',
  ProductQuestion = 'product_question',
  Complaint = 'complaint',
  Legal = 'legal',
  Medical = 'medical',
  Payment = 'payment',
  Other = 'other',
}

export enum Urgency {
  Low = 'low',
  Normal = 'normal',
  High = 'high',
}

export enum RunStatus {
  Queued = 'queued',
  Running = 'running',
  Completed = 'completed',
  Escalated = 'escalated',
  Failed = 'failed',
}

export enum DraftStatus {
  Pending = 'pending',
  Approved = 'approved',
  Edited = 'edited',
  Rejected = 'rejected',
}

export enum StepStatus {
  Ok = 'ok',
  Blocked = 'blocked',
  Error = 'error',
}

export enum StepType {
  Llm = 'llm',
  Tool = 'tool',
}

export enum TemplateKind {
  Tone = 'tone',
  Instruction = 'instruction',
}

export enum LabelColor {
  Slate = 'slate',
  Red = 'red',
  Orange = 'orange',
  Amber = 'amber',
  Green = 'green',
  Teal = 'teal',
  Blue = 'blue',
  Violet = 'violet',
  Pink = 'pink',
}

export enum EmailView {
  All = 'all',
  Inbox = 'inbox',
  Important = 'important',
  Spam = 'spam',
  Trash = 'trash',
}

export enum EmailSort {
  Received = 'received',
  Urgency = 'urgency',
  Category = 'category',
  Sender = 'sender',
  Subject = 'subject',
}

export enum SortOrder {
  Asc = 'asc',
  Desc = 'desc',
}

export enum EmailSource {
  Paste = 'paste',
  Eml = 'eml',
  Demo = 'demo',
  Imap = 'imap',
}

export enum ScenarioKind {
  Fetch = 'fetch',
  Send = 'send',
}

export enum MailProvider {
  Gmail = 'gmail',
  Outlook = 'outlook',
  Seznam = 'seznam',
  Custom = 'custom',
}

export enum AttachmentKind {
  Text = 'text',
  Image = 'image',
}
