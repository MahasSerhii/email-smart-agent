from dataclasses import dataclass
from uuid import UUID

from email_agent.constants.enums import EmailSort, EmailView, SortOrder


@dataclass(frozen=True)
class EmailQuery:
    view: EmailView = EmailView.INBOX
    mailbox_id: UUID | None = None
    label_id: UUID | None = None
    search: str | None = None
    sort: EmailSort = EmailSort.RECEIVED
    order: SortOrder = SortOrder.DESC
