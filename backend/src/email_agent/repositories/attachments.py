from uuid import UUID

from email_agent.constants.enums import AttachmentKind
from email_agent.database import Database
from email_agent.models.domain import AttachmentRow
from email_agent.models.usage import TotalRow

COLUMNS = "id, email_id, filename, content_type, kind, size_bytes, extracted_text, created_at"


class AttachmentsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def list_for_email(self, email_id: UUID) -> list[AttachmentRow]:
        return await self._db.fetch(
            AttachmentRow,
            f"SELECT {COLUMNS} FROM attachments WHERE email_id = %s ORDER BY created_at, id",
            (email_id,),
        )

    async def count(self, email_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM attachments WHERE email_id = %s",
            (email_id,),
        )
        return int(row.total) if row else 0

    async def insert(
        self,
        email_id: UUID,
        owner_id: UUID,
        filename: str,
        content_type: str,
        kind: AttachmentKind,
        size_bytes: int,
        extracted_text: str,
    ) -> AttachmentRow:
        row = await self._db.fetch_one(
            AttachmentRow,
            f"""INSERT INTO attachments
                (email_id, owner_id, filename, content_type, kind, size_bytes, extracted_text)
                VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING {COLUMNS}""",
            (email_id, owner_id, filename, content_type, kind, size_bytes, extracted_text),
        )
        if row is None:
            message = "Attachment insert returned no row"
            raise RuntimeError(message)
        return row

    async def delete(self, attachment_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM attachments WHERE id = %s AND owner_id = %s", (attachment_id, owner_id)
        )
        return deleted > 0
