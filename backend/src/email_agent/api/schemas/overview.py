from uuid import UUID

from email_agent.api.schemas.base import ApiModel
from email_agent.constants.enums import EmailCategory, Urgency


class CategoryCount(ApiModel):
    category: EmailCategory
    count: int


class UrgencyCount(ApiModel):
    urgency: Urgency
    count: int


class MailboxCountView(ApiModel):
    mailbox_id: UUID | None
    total: int
    awaiting_review: int


class LabelCountView(ApiModel):
    label_id: UUID
    total: int


class OverviewView(ApiModel):
    total: int
    awaiting_review: int
    approved: int
    rejected: int
    escalated: int
    processing: int
    failed: int
    starred: int
    spam: int
    trashed: int
    outbox: int
    ignored: int
    by_category: list[CategoryCount]
    by_urgency: list[UrgencyCount]
    by_mailbox: list[MailboxCountView]
    by_label: list[LabelCountView]
