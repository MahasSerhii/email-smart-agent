from dataclasses import dataclass, field
from uuid import UUID

from email_agent.constants.enums import EmailStatus, EmailView
from email_agent.constants.sorting import EmailSort, SortOrder
from email_agent.models.email_filters import EmailFilters


@dataclass(frozen=True)
class EmailQuery:
    view: EmailView = EmailView.INBOX
    mailbox_id: UUID | None = None
    label_id: UUID | None = None
    search: str | None = None
    sort: EmailSort = EmailSort.RECEIVED
    order: SortOrder = SortOrder.DESC
    status: EmailStatus | None = None
    filters: EmailFilters = field(default_factory=EmailFilters)
