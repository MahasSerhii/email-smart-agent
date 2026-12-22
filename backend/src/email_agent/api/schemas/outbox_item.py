from uuid import UUID

from email_agent.api.schemas.base import ApiModel, UtcDatetime
from email_agent.constants.enums import OutboxOrigin, OutboxStatus


class OutboxItem(ApiModel):
    id: UUID
    to_address: str
    subject: str
    body: str
    created_at: UtcDatetime
    send_at: UtcDatetime | None
    sent_at: UtcDatetime | None
    status: OutboxStatus
    origin: OutboxOrigin
    failure_reason: str | None = None
