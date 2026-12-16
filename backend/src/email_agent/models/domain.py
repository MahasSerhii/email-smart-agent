from dataclasses import dataclass, field
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import (
    AttachmentKind,
    AuditAction,
    AuditActor,
    DraftStatus,
    EmailCategory,
    EmailSource,
    EmailStatus,
    LabelColor,
    MailProvider,
    OrderStatus,
    RunStatus,
    StepStatus,
    StepType,
    TemplateKind,
    ThreadStatus,
    Urgency,
)
from email_agent.constants.instruction import InstructionSource
from email_agent.models.json_types import JsonObject


class ParsedEmail(BaseModel):
    model_config = ConfigDict(frozen=True)

    sender: str
    subject: str
    body: str
    message_id: str | None
    sent_at: datetime | None


class EmailRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    source: EmailSource
    sender: str
    subject: str
    body: str
    language: str | None
    category: EmailCategory | None
    urgency: Urgency | None
    injection_suspected: bool
    mailbox_id: UUID | None = None
    starred: bool = False
    spam: bool = False
    thread_status: ThreadStatus = ThreadStatus.OPEN
    status_override: EmailStatus | None = None
    trashed_at: datetime | None = None
    label_ids: list[UUID] = []
    comment_count: int = 0
    attachment_count: int = 0
    received_at: datetime
    run_id: UUID | None = None
    run_status: RunStatus | None = None
    draft_status: DraftStatus | None = None


class RunRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    email_id: UUID
    status: RunStatus
    tone: str
    tone_guide: str
    instruction: str | None
    instruction_source: InstructionSource = InstructionSource.NONE
    reference_urls: list[str] = []
    source_ids: list[UUID] = []
    total_tokens: int
    cost_usd: float
    error: str | None
    started_at: datetime | None
    finished_at: datetime | None
    created_at: datetime


class StepRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    seq: int
    type: StepType
    name: str
    status: StepStatus
    input: JsonObject
    output: JsonObject
    tokens: int
    duration_ms: int


class NewStep(BaseModel):
    model_config = ConfigDict(frozen=True)

    run_id: UUID
    type: StepType
    name: str
    status: StepStatus
    input: JsonObject
    output: JsonObject
    tokens: int = 0
    duration_ms: int = 0


class DraftRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    run_id: UUID
    subject: str
    body: str
    original_body: str
    status: DraftStatus
    reject_reason: str | None
    reviewed_at: datetime | None
    created_at: datetime


class DraftOwner(BaseModel):
    model_config = ConfigDict(frozen=True)

    draft: DraftRow
    email_id: UUID
    sender: str


class AuditRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    actor: AuditActor
    action: AuditAction
    payload: JsonObject
    created_at: datetime


class KbHit(BaseModel):
    model_config = ConfigDict(frozen=True)

    slug: str
    title: str
    snippet: str


class OrderItem(BaseModel):
    model_config = ConfigDict(frozen=True)

    name: str
    quantity: int


class Order(BaseModel):
    model_config = ConfigDict(frozen=True)

    order_id: str
    status: OrderStatus
    items: list[OrderItem]
    carrier: str | None
    tracking_number: str | None
    estimated_delivery: str | None


@dataclass(frozen=True)
class TemplateLinks:
    triggers: list[str] = field(default_factory=list)
    source_ids: list[UUID] = field(default_factory=list)
    tone_id: UUID | None = None
    label_id: UUID | None = None


class TemplateRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    kind: TemplateKind
    name: str
    content: str
    enabled: bool
    is_default: bool
    triggers: list[str] = []
    source_ids: list[UUID] = []
    tone_id: UUID | None = None
    label_id: UUID | None = None


class MailboxRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    name: str
    enabled: bool


class OverviewRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    mailbox_id: UUID | None
    category: EmailCategory | None
    urgency: Urgency | None
    run_status: RunStatus | None
    draft_status: DraftStatus | None
    status_override: EmailStatus | None
    trashed: bool
    starred: bool
    spam: bool
    total: int


class LabelCountRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    label_id: UUID
    total: int


class LabelRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    name: str
    color: LabelColor
    show_in_sidebar: bool = True
    show_in_list: bool = True


class CommentRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    email_id: UUID
    body: str
    created_at: datetime
    updated_at: datetime | None


class TranslationRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    language: str
    subject: str
    body: str


class AttachmentRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    email_id: UUID
    filename: str
    content_type: str
    kind: AttachmentKind
    size_bytes: int
    extracted_text: str
    created_at: datetime


class ConnectionRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    mailbox_id: UUID
    owner_id: UUID
    provider: MailProvider
    host: str
    port: int
    username: str
    password_enc: str
    folder: str
    drafts_folder: str
    uid_validity: int | None
    last_uid: int
    last_synced_at: datetime | None
    last_error: str | None
