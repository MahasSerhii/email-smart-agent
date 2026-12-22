from uuid import UUID

from pydantic import Field

from email_agent.api.schemas.base import ApiModel, UtcDatetime
from email_agent.api.schemas.outbox_item import OutboxItem
from email_agent.api.schemas.priority import PriorityView
from email_agent.api.schemas.sources import SourceUseView
from email_agent.constants.enums import (
    AttachmentKind,
    AuditAction,
    AuditActor,
    DraftStatus,
    EmailCategory,
    EmailSource,
    EmailStatus,
    OutboxStatus,
    RunStatus,
    StepStatus,
    StepType,
    ThreadStatus,
    Urgency,
)
from email_agent.constants.limits import (
    DRAFT_BODY_MAX_LENGTH,
    INSTRUCTION_MAX_LENGTH,
    MAX_LABELS,
    MAX_REFERENCE_URLS,
    REJECT_REASON_MAX_LENGTH,
)
from email_agent.constants.reply_source import ReplySource
from email_agent.models.json_types import JsonObject


class RunOptionsRequest(ApiModel):
    tone_id: UUID | None = None
    instruction: str | None = Field(default=None, max_length=INSTRUCTION_MAX_LENGTH)
    reference_urls: list[str] = Field(default_factory=list, max_length=MAX_REFERENCE_URLS)


class CreateEmailRequest(RunOptionsRequest):
    raw: str = Field(min_length=1)
    mailbox_id: UUID | None = None


class ApproveDraftRequest(ApiModel):
    body: str | None = Field(default=None, min_length=1, max_length=DRAFT_BODY_MAX_LENGTH)


class SaveDraftBodyRequest(ApiModel):
    body: str = Field(min_length=1, max_length=DRAFT_BODY_MAX_LENGTH)


class RejectDraftRequest(ApiModel):
    reason: str | None = Field(default=None, max_length=REJECT_REASON_MAX_LENGTH)


class EmailSummary(ApiModel):
    id: UUID
    source: EmailSource
    sender: str
    subject: str
    category: EmailCategory | None
    urgency: Urgency | None
    language: str | None
    injection_suspected: bool
    mailbox_id: UUID | None
    starred: bool
    spam: bool
    thread_status: ThreadStatus
    trashed_at: UtcDatetime | None
    label_ids: list[UUID]
    comment_count: int
    attachment_count: int
    received_at: UtcDatetime
    run_status: RunStatus | None
    draft_status: DraftStatus | None
    outbox_status: OutboxStatus | None = None
    outbox_send_at: UtcDatetime | None = None
    status: EmailStatus | None = None


class EmailList(ApiModel):
    emails: list[EmailSummary]


class RunStepView(ApiModel):
    seq: int
    type: StepType
    name: str
    status: StepStatus
    input: JsonObject
    output: JsonObject
    tokens: int
    duration_ms: int


class RunView(ApiModel):
    id: UUID
    status: RunStatus
    tone: str
    instruction: str | None
    reference_urls: list[str]
    total_tokens: int
    cost_usd: float
    error: str | None
    steps: list[RunStepView]


class DraftView(ApiModel):
    id: UUID
    subject: str
    body: str
    original_body: str
    status: DraftStatus
    reject_reason: str | None
    reviewed_at: UtcDatetime | None


class AuditEntry(ApiModel):
    actor: AuditActor
    action: AuditAction
    payload: JsonObject
    created_at: UtcDatetime


class EmailDetailHead(EmailSummary):
    body: str


class AttachmentView(ApiModel):
    id: UUID
    filename: str
    kind: AttachmentKind
    content_type: str
    size_bytes: int
    preview: str
    created_at: UtcDatetime


class AttachmentList(ApiModel):
    attachments: list[AttachmentView]


class EmailDetail(ApiModel):
    email: EmailDetailHead
    run: RunView | None
    draft: DraftView | None
    audit: list[AuditEntry]
    attachments: list[AttachmentView]
    priority: PriorityView
    outbox: OutboxItem | None
    sources_used: list[SourceUseView]
    reply_source: ReplySource | None = None


class CreatedEmails(ApiModel):
    email_ids: list[UUID]


class UpdateEmailRequest(ApiModel):
    starred: bool | None = None
    spam: bool | None = None
    thread_status: ThreadStatus | None = None
    status: EmailStatus | None = None
    label_ids: list[UUID] | None = Field(default=None, max_length=MAX_LABELS)
