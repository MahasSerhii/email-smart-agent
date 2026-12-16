from dataclasses import dataclass
from uuid import UUID

from email_agent.constants.enums import EmailStatus, ThreadStatus


@dataclass(frozen=True)
class EmailPatch:
    starred: bool | None = None
    spam: bool | None = None
    thread_status: ThreadStatus | None = None
    label_ids: list[UUID] | None = None
    status: EmailStatus | None = None
