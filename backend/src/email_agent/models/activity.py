from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import AuditAction


class ActivityRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    action: AuditAction
    created_at: datetime
    email_id: UUID
    subject: str
    from_address: str
    total: int
