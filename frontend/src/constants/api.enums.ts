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

export enum PriorityRuleKind {
  NewEmail = 'new_email',
  Keywords = 'keywords',
  FirstFromSenderToday = 'first_from_sender_today',
  RepeatFromSenderToday = 'repeat_from_sender_today',
  HasAttachment = 'has_attachment',
}

export enum AuditAction {
  EmailReceived = 'email_received',
  RunStarted = 'run_started',
  LlmCall = 'llm_call',
  ToolCall = 'tool_call',
  ToolBlocked = 'tool_blocked',
  InjectionSuspected = 'injection_suspected',
  Escalated = 'escalated',
  DraftCreated = 'draft_created',
  DraftApproved = 'draft_approved',
  DraftEdited = 'draft_edited',
  DraftRejected = 'draft_rejected',
  RunFailed = 'run_failed',
  OutboxWritten = 'outbox_written',
  DraftSavedToMailbox = 'draft_saved_to_mailbox',
  DraftSaveFailed = 'draft_save_failed',
  ApiCallOk = 'api_call_ok',
  ApiCallFailed = 'api_call_failed',
  PageRead = 'page_read',
  PageFailed = 'page_failed',
  MailSent = 'mail_sent',
  MailSendFailed = 'mail_send_failed',
  MailCancelled = 'mail_cancelled',
  AutoReplyQueued = 'auto_reply_queued',
  AutoReplySkipped = 'auto_reply_skipped',
  SourceUsed = 'source_used',
  TemplateMatched = 'template_matched',
  EmailIgnored = 'email_ignored',
}

export enum ReplySource {
  ModelWithData = 'model_with_data',
  Model = 'model',
  Fallback = 'fallback',
  Template = 'template',
}

export enum SendFailure {
  OwnAddress = 'own_address',
  DailyLimit = 'daily_limit',
  NotConfigured = 'not_configured',
  Provider = 'provider',
}

export enum OutboxStatus {
  Saved = 'saved',
  Queued = 'queued',
  Sent = 'sent',
  Failed = 'failed',
  Cancelled = 'cancelled',
}

export enum OutboxOrigin {
  Manual = 'manual',
  Auto = 'auto',
}

export enum ThreadStatus {
  Open = 'open',
  Pending = 'pending',
  Closed = 'closed',
}

export enum EmailStatus {
  AwaitingReview = 'awaiting_review',
  Approved = 'approved',
  Rejected = 'rejected',
  Escalated = 'escalated',
  Processing = 'processing',
  Failed = 'failed',
}

export enum EmailSort {
  Received = 'received',
  Urgency = 'urgency',
  Category = 'category',
  Sender = 'sender',
  Subject = 'subject',
  Status = 'status',
  Label = 'label',
  Starred = 'starred',
  Attachments = 'attachments',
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

export enum ReferenceMarker {
  Source = '//',
  Tone = '##',
}

export enum SourceKind {
  Document = 'document',
  Spreadsheet = 'spreadsheet',
  Image = 'image',
  Webpage = 'webpage',
}

export enum AttachmentKind {
  Text = 'text',
  Image = 'image',
}

export enum BadgeKey {
  CategoryOrderStatus = 'category_order_status',
  CategoryScheduling = 'category_scheduling',
  CategoryProductQuestion = 'category_product_question',
  CategoryComplaint = 'category_complaint',
  CategoryLegal = 'category_legal',
  CategoryPayment = 'category_payment',
  CategoryOther = 'category_other',
  UrgencyLow = 'urgency_low',
  UrgencyNormal = 'urgency_normal',
  UrgencyHigh = 'urgency_high',
  RunQueued = 'run_queued',
  RunRunning = 'run_running',
  RunCompleted = 'run_completed',
  RunEscalated = 'run_escalated',
  RunFailed = 'run_failed',
  DraftPending = 'draft_pending',
  DraftApproved = 'draft_approved',
  DraftEdited = 'draft_edited',
  DraftRejected = 'draft_rejected',
  ThreadOpen = 'thread_open',
  ThreadPending = 'thread_pending',
  ThreadClosed = 'thread_closed',
  Language = 'language',
  Injection = 'injection',
}
