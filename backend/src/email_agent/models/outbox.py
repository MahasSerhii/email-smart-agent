from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import OutboxOrigin, OutboxStatus


class OutboxRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    owner_id: UUID
    draft_id: UUID | None
    email_id: UUID | None
    to_address: str
    subject: str
    body: str
    created_at: datetime
    send_at: datetime | None
    sent_at: datetime | None
    cancelled_at: datetime | None
    failed_at: datetime | None
    failure_reason: str | None = None
    origin: OutboxOrigin = OutboxOrigin.MANUAL

    @property
    def status(self) -> OutboxStatus:
        if self.sent_at:
            return OutboxStatus.SENT
        if self.cancelled_at:
            return OutboxStatus.CANCELLED
        if self.failed_at:
            return OutboxStatus.FAILED
        return OutboxStatus.QUEUED if self.send_at else OutboxStatus.SAVED
