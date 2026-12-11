from uuid import UUID

from email_agent.database import Database
from email_agent.models.domain import MailboxRow
from email_agent.models.usage import TotalRow

COLUMNS = "id, owner_id, name, enabled"


class MailboxesRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def list_for_owner(self, owner_id: UUID) -> list[MailboxRow]:
        return await self._db.fetch(
            MailboxRow,
            f"SELECT {COLUMNS} FROM mailboxes WHERE owner_id = %s ORDER BY created_at, id",
            (owner_id,),
        )

    async def find_owned(self, mailbox_id: UUID, owner_id: UUID) -> MailboxRow | None:
        return await self._db.fetch_one(
            MailboxRow,
            f"SELECT {COLUMNS} FROM mailboxes WHERE id = %s AND owner_id = %s",
            (mailbox_id, owner_id),
        )

    async def count(self, owner_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM mailboxes WHERE owner_id = %s",
            (owner_id,),
        )
        return int(row.total) if row else 0

    async def insert(self, owner_id: UUID, name: str) -> MailboxRow:
        row = await self._db.fetch_one(
            MailboxRow,
            f"INSERT INTO mailboxes (owner_id, name) VALUES (%s, %s) RETURNING {COLUMNS}",
            (owner_id, name),
        )
        if row is None:
            message = "Mailbox insert returned no row"
            raise RuntimeError(message)
        return row

    async def update(self, mailbox: MailboxRow) -> MailboxRow | None:
        return await self._db.fetch_one(
            MailboxRow,
            f"""UPDATE mailboxes SET name = %s, enabled = %s
                WHERE id = %s AND owner_id = %s RETURNING {COLUMNS}""",
            (mailbox.name, mailbox.enabled, mailbox.id, mailbox.owner_id),
        )

    async def delete(self, mailbox_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM mailboxes WHERE id = %s AND owner_id = %s", (mailbox_id, owner_id)
        )
        return deleted > 0
