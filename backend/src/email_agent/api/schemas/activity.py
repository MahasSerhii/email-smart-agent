from uuid import UUID

from email_agent.api.schemas.base import ApiModel, UtcDatetime
from email_agent.constants.enums import AuditAction


class ActivityEvent(ApiModel):
    id: UUID
    action: AuditAction
    created_at: UtcDatetime
    email_id: UUID
    subject: str
    from_address: str


class ActivityList(ApiModel):
    items: list[ActivityEvent]
    total: int
