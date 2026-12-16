from email_agent.api.schemas.base import ApiModel
from email_agent.api.schemas.email import DraftView
from email_agent.api.schemas.outbox_item import OutboxItem


class OutboxList(ApiModel):
    items: list[OutboxItem]


class ReviewResult(ApiModel):
    draft: DraftView
    outbox: OutboxItem | None


class MetaResponse(ApiModel):
    model: str
    sending_enabled: bool
    instruction_max_length: int
    tone_guide_max_length: int
    name_max_length: int
    max_templates_per_kind: int
    max_mailboxes: int
    draft_max_length: int
    max_email_chars: int
    max_emails: int
    demo_email_count: int
    server_mailbox_available: bool
