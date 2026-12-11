from uuid import UUID

from email_agent.database import Database
from email_agent.models.domain import CommentRow
from email_agent.models.usage import TotalRow

COLUMNS = "id, email_id, body, created_at, updated_at"


class CommentsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def list_for_email(self, email_id: UUID) -> list[CommentRow]:
        return await self._db.fetch(
            CommentRow,
            f"SELECT {COLUMNS} FROM email_comments WHERE email_id = %s ORDER BY created_at, id",
            (email_id,),
        )

    async def count(self, email_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM email_comments WHERE email_id = %s",
            (email_id,),
        )
        return int(row.total) if row else 0

    async def insert(self, email_id: UUID, owner_id: UUID, body: str) -> CommentRow:
        row = await self._db.fetch_one(
            CommentRow,
            f"""INSERT INTO email_comments (email_id, owner_id, body) VALUES (%s, %s, %s)
                RETURNING {COLUMNS}""",
            (email_id, owner_id, body),
        )
        if row is None:
            message = "Comment insert returned no row"
            raise RuntimeError(message)
        return row

    async def update(self, comment_id: UUID, owner_id: UUID, body: str) -> CommentRow | None:
        return await self._db.fetch_one(
            CommentRow,
            f"""UPDATE email_comments SET body = %s, updated_at = now()
                WHERE id = %s AND owner_id = %s RETURNING {COLUMNS}""",
            (body, comment_id, owner_id),
        )

    async def delete(self, comment_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM email_comments WHERE id = %s AND owner_id = %s", (comment_id, owner_id)
        )
        return deleted > 0
