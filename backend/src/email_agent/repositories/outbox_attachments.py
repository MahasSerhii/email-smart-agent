from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.database import Database
from email_agent.models.mail import MailAttachment


class OutboxAttachmentRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    filename: str
    content_type: str
    data: bytes


class OutboxAttachmentsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def add(self, outbox_id: UUID, files: tuple[MailAttachment, ...]) -> None:
        for item in files:
            await self._db.execute(
                """INSERT INTO outbox_attachments (outbox_id, filename, content_type, data)
                   VALUES (%s, %s, %s, %s)""",
                (outbox_id, item.filename, item.content_type, item.data),
            )

    async def list_for(self, outbox_id: UUID) -> tuple[MailAttachment, ...]:
        rows = await self._db.fetch(
            OutboxAttachmentRow,
            """SELECT filename, content_type, data FROM outbox_attachments
               WHERE outbox_id = %s ORDER BY filename""",
            (outbox_id,),
        )
        return tuple(
            MailAttachment(row.filename, row.content_type, bytes(row.data)) for row in rows
        )
