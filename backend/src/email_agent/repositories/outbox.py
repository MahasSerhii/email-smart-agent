from uuid import UUID

from email_agent.constants.enums import OutboxOrigin
from email_agent.constants.send_guard import SendFailure
from email_agent.database import Database
from email_agent.models.outbox import OutboxRow
from email_agent.models.usage import TotalRow

OUTBOX_COLUMNS = """id, owner_id, draft_id, email_id, to_address, subject, body, created_at,
    send_at, sent_at, cancelled_at, failed_at, origin, failure_reason"""
CLAIM_BATCH = 10


class OutboxRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def create(
        self,
        draft_id: UUID | None,
        email_id: UUID | None,
        owner_id: UUID,
        to_address: str,
        subject: str,
        body: str,
        delay_seconds: int | None,
        origin: OutboxOrigin = OutboxOrigin.MANUAL,
    ) -> OutboxRow:
        row = await self._db.fetch_one(
            OutboxRow,
            f"""INSERT INTO outbox (draft_id, email_id, owner_id, to_address, subject, body, send_at, origin)
                VALUES (%s, %s, %s, %s, %s, %s,
                        CASE WHEN %s::int IS NULL THEN NULL
                             ELSE now() + make_interval(secs => %s::int) END, %s)
                RETURNING {OUTBOX_COLUMNS}""",
            (
                draft_id,
                email_id,
                owner_id,
                to_address,
                subject,
                body,
                delay_seconds,
                delay_seconds,
                origin,
            ),
        )
        if row is None:
            message = "Outbox insert returned no row"
            raise RuntimeError(message)
        return row

    async def count(self, owner_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM outbox WHERE owner_id = %s",
            (owner_id,),
        )
        return int(row.total) if row else 0

    async def list_for_owner(self, owner_id: UUID, limit: int) -> list[OutboxRow]:
        return await self._db.fetch(
            OutboxRow,
            f"""SELECT {OUTBOX_COLUMNS} FROM outbox WHERE owner_id = %s
                ORDER BY created_at DESC LIMIT %s""",
            (owner_id, limit),
        )

    async def find_latest_for_draft(self, draft_id: UUID) -> OutboxRow | None:
        return await self._db.fetch_one(
            OutboxRow,
            f"""SELECT {OUTBOX_COLUMNS} FROM outbox WHERE draft_id = %s
                ORDER BY created_at DESC LIMIT 1""",
            (draft_id,),
        )

    async def claim_due(self) -> list[OutboxRow]:
        return await self._db.fetch(
            OutboxRow,
            f"""UPDATE outbox SET claimed_at = now() WHERE id IN (
                  SELECT id FROM outbox
                  WHERE send_at <= now() AND claimed_at IS NULL AND cancelled_at IS NULL
                  ORDER BY send_at FOR UPDATE SKIP LOCKED LIMIT {CLAIM_BATCH})
                RETURNING {OUTBOX_COLUMNS}""",
            (),
        )

    async def cancel(self, outbox_id: UUID, owner_id: UUID) -> OutboxRow | None:
        return await self._db.fetch_one(
            OutboxRow,
            f"""UPDATE outbox SET cancelled_at = now()
                WHERE id = %s AND owner_id = %s AND send_at IS NOT NULL AND claimed_at IS NULL
                  AND sent_at IS NULL AND cancelled_at IS NULL
                RETURNING {OUTBOX_COLUMNS}""",
            (outbox_id, owner_id),
        )

    async def find_owned(self, outbox_id: UUID, owner_id: UUID) -> OutboxRow | None:
        return await self._db.fetch_one(
            OutboxRow,
            f"SELECT {OUTBOX_COLUMNS} FROM outbox WHERE id = %s AND owner_id = %s",
            (outbox_id, owner_id),
        )

    async def mark_sent(self, outbox_id: UUID) -> OutboxRow:
        return await self._finish(outbox_id, "sent_at")

    async def mark_failed(self, outbox_id: UUID, reason: SendFailure) -> OutboxRow:
        row = await self._db.fetch_one(
            OutboxRow,
            f"""UPDATE outbox SET failed_at = now(), failure_reason = %s
                WHERE id = %s RETURNING {OUTBOX_COLUMNS}""",
            (reason, outbox_id),
        )
        if row is None:
            message = "Outbox row was not found"
            raise RuntimeError(message)
        return row

    async def count_sent_since(self, owner_id: UUID, hours: int) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            """SELECT COUNT(*)::float AS total FROM outbox
               WHERE owner_id = %s AND sent_at > now() - make_interval(hours => %s)""",
            (owner_id, hours),
        )
        return int(row.total) if row else 0

    async def _finish(self, outbox_id: UUID, column: str) -> OutboxRow:
        row = await self._db.fetch_one(
            OutboxRow,
            f"UPDATE outbox SET {column} = now() WHERE id = %s RETURNING {OUTBOX_COLUMNS}",
            (outbox_id,),
        )
        if row is None:
            message = "Outbox row was not found"
            raise RuntimeError(message)
        return row
