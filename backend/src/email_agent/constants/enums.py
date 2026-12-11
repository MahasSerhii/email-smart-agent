from enum import StrEnum


class Locale(StrEnum):
    EN = "en"
    UK = "uk"
    CS = "cs"
    DE = "de"


class EmailCategory(StrEnum):
    ORDER_STATUS = "order_status"
    SCHEDULING = "scheduling"
    PRODUCT_QUESTION = "product_question"
    COMPLAINT = "complaint"
    LEGAL = "legal"
    MEDICAL = "medical"
    PAYMENT = "payment"
    OTHER = "other"


class Urgency(StrEnum):
    LOW = "low"
    NORMAL = "normal"
    HIGH = "high"


class TonePreset(StrEnum):
    FORMAL = "formal"
    FRIENDLY = "friendly"
    CONCISE = "concise"


class TemplateKind(StrEnum):
    TONE = "tone"
    INSTRUCTION = "instruction"


class LabelColor(StrEnum):
    SLATE = "slate"
    RED = "red"
    ORANGE = "orange"
    AMBER = "amber"
    GREEN = "green"
    TEAL = "teal"
    BLUE = "blue"
    VIOLET = "violet"
    PINK = "pink"


class EmailView(StrEnum):
    ALL = "all"
    INBOX = "inbox"
    IMPORTANT = "important"
    SPAM = "spam"
    TRASH = "trash"


class EmailSort(StrEnum):
    RECEIVED = "received"
    URGENCY = "urgency"
    CATEGORY = "category"
    SENDER = "sender"
    SUBJECT = "subject"


class SortOrder(StrEnum):
    ASC = "asc"
    DESC = "desc"


class EmailSource(StrEnum):
    PASTE = "paste"
    EML = "eml"
    DEMO = "demo"
    IMAP = "imap"


class RunStatus(StrEnum):
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    ESCALATED = "escalated"
    FAILED = "failed"


class StepType(StrEnum):
    LLM = "llm"
    TOOL = "tool"


class StepStatus(StrEnum):
    OK = "ok"
    BLOCKED = "blocked"
    ERROR = "error"


class ToolName(StrEnum):
    SEARCH_KNOWLEDGE_BASE = "search_knowledge_base"
    CHECK_CALENDAR = "check_calendar"
    LOOKUP_ORDER = "lookup_order"
    ESCALATE_TO_HUMAN = "escalate_to_human"


class DraftStatus(StrEnum):
    PENDING = "pending"
    APPROVED = "approved"
    EDITED = "edited"
    REJECTED = "rejected"


class AuditActor(StrEnum):
    SYSTEM = "system"
    AGENT = "agent"
    HUMAN = "human"


class AuditAction(StrEnum):
    EMAIL_RECEIVED = "email_received"
    RUN_STARTED = "run_started"
    LLM_CALL = "llm_call"
    TOOL_CALL = "tool_call"
    TOOL_BLOCKED = "tool_blocked"
    INJECTION_SUSPECTED = "injection_suspected"
    ESCALATED = "escalated"
    DRAFT_CREATED = "draft_created"
    DRAFT_APPROVED = "draft_approved"
    DRAFT_EDITED = "draft_edited"
    DRAFT_REJECTED = "draft_rejected"
    RUN_FAILED = "run_failed"
    OUTBOX_WRITTEN = "outbox_written"
    DRAFT_SAVED_TO_MAILBOX = "draft_saved_to_mailbox"
    DRAFT_SAVE_FAILED = "draft_save_failed"
    API_CALL_OK = "api_call_ok"
    API_CALL_FAILED = "api_call_failed"
    PAGE_READ = "page_read"
    PAGE_FAILED = "page_failed"


class UsageKind(StrEnum):
    CHAT = "chat"
    TRANSCRIPTION = "transcription"


class AgentTask(StrEnum):
    CLASSIFY = "classify"
    ACT = "act"
    TRANSLATE = "translate"


class AgentActionKind(StrEnum):
    TOOL = "tool"
    DRAFT = "draft"


class ExpectedOutcome(StrEnum):
    DRAFT = "draft"
    ESCALATE = "escalate"


class OrderStatus(StrEnum):
    PROCESSING = "processing"
    SHIPPED = "shipped"
    DELIVERED = "delivered"
    RETURNED = "returned"
    CANCELLED = "cancelled"


class AttachmentKind(StrEnum):
    TEXT = "text"
    IMAGE = "image"


class ErrorCode(StrEnum):
    VALIDATION_FAILED = "VALIDATION_FAILED"
    EMAIL_NOT_FOUND = "EMAIL_NOT_FOUND"
    DRAFT_NOT_FOUND = "DRAFT_NOT_FOUND"
    DRAFT_ALREADY_REVIEWED = "DRAFT_ALREADY_REVIEWED"
    EMAIL_TOO_LARGE = "EMAIL_TOO_LARGE"
    UNSUPPORTED_FILE_TYPE = "UNSUPPORTED_FILE_TYPE"
    TOO_MANY_EMAILS = "TOO_MANY_EMAILS"
    RUN_IN_PROGRESS = "RUN_IN_PROGRESS"
    TEMPLATE_NOT_FOUND = "TEMPLATE_NOT_FOUND"
    TEMPLATE_DISABLED = "TEMPLATE_DISABLED"
    TEMPLATE_LIMIT_REACHED = "TEMPLATE_LIMIT_REACHED"
    MAILBOX_NOT_FOUND = "MAILBOX_NOT_FOUND"
    MAILBOX_LIMIT_REACHED = "MAILBOX_LIMIT_REACHED"
    COMMENT_NOT_FOUND = "COMMENT_NOT_FOUND"
    TOO_MANY_COMMENTS = "TOO_MANY_COMMENTS"
    LABEL_NOT_FOUND = "LABEL_NOT_FOUND"
    LABEL_LIMIT_REACHED = "LABEL_LIMIT_REACHED"
    ATTACHMENT_NOT_FOUND = "ATTACHMENT_NOT_FOUND"
    ATTACHMENT_UNSUPPORTED = "ATTACHMENT_UNSUPPORTED"
    ATTACHMENT_TOO_LARGE = "ATTACHMENT_TOO_LARGE"
    ATTACHMENT_UNREADABLE = "ATTACHMENT_UNREADABLE"
    TOO_MANY_ATTACHMENTS = "TOO_MANY_ATTACHMENTS"
    MAIL_NOT_CONFIGURED = "MAIL_NOT_CONFIGURED"
    MAIL_CONNECTION_FAILED = "MAIL_CONNECTION_FAILED"
    MAIL_AUTH_FAILED = "MAIL_AUTH_FAILED"
    MAIL_HOST_BLOCKED = "MAIL_HOST_BLOCKED"
    CONNECTION_NOT_FOUND = "CONNECTION_NOT_FOUND"
    SERVER_MAILBOX_NOT_SET = "SERVER_MAILBOX_NOT_SET"
    SCENARIO_NOT_FOUND = "SCENARIO_NOT_FOUND"
    SCENARIO_LIMIT_REACHED = "SCENARIO_LIMIT_REACHED"
    SCENARIO_NOT_TESTABLE = "SCENARIO_NOT_TESTABLE"
    API_HOST_BLOCKED = "API_HOST_BLOCKED"
    API_CALL_FAILED = "API_CALL_FAILED"
    BUDGET_EXCEEDED = "BUDGET_EXCEEDED"
    LLM_DISABLED = "LLM_DISABLED"
    LLM_FAILED = "LLM_FAILED"
    AGENT_OUTPUT_INVALID = "AGENT_OUTPUT_INVALID"
    AGENT_TIMEOUT = "AGENT_TIMEOUT"
    TOOL_FAILED = "TOOL_FAILED"
    AUDIO_INVALID = "AUDIO_INVALID"
    INTERNAL_ERROR = "INTERNAL_ERROR"


class MailProvider(StrEnum):
    GMAIL = "gmail"
    OUTLOOK = "outlook"
    SEZNAM = "seznam"
    CUSTOM = "custom"


class ScenarioKind(StrEnum):
    FETCH = "fetch"
    SEND = "send"


class HttpMethod(StrEnum):
    GET = "GET"
    POST = "POST"
