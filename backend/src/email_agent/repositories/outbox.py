from uuid import UUID

from email_agent.database import Database
from email_agent.models.domain import OutboxRow

OUTBOX_COLUMNS = "id, draft_id, to_address, subject, body, created_at, sent_at"


class OutboxRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def create(
        self, draft_id: UUID, owner_id: UUID, to_address: str, subject: str, body: str
    ) -> OutboxRow:
        row = await self._db.fetch_one(
            OutboxRow,
            f"""INSERT INTO outbox (draft_id, owner_id, to_address, subject, body)
                VALUES (%s, %s, %s, %s, %s) RETURNING {OUTBOX_COLUMNS}""",
            (draft_id, owner_id, to_address, subject, body),
        )
        if row is None:
            message = "Outbox insert returned no row"
            raise RuntimeError(message)
        return row

    async def list_for_owner(self, owner_id: UUID, limit: int) -> list[OutboxRow]:
        return await self._db.fetch(
            OutboxRow,
            f"""SELECT {OUTBOX_COLUMNS} FROM outbox WHERE owner_id = %s
                ORDER BY created_at DESC LIMIT %s""",
            (owner_id, limit),
        )
