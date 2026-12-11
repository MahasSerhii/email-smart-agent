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
    by_category: list[CategoryCount]
    by_urgency: list[UrgencyCount]
    by_mailbox: list[MailboxCountView]
