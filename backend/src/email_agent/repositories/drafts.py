from uuid import UUID

from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import DraftStatus
from email_agent.database import Database
from email_agent.models.domain import DraftOwner, DraftRow

DRAFT_COLUMNS = """d.id, d.run_id, d.subject, d.body, d.original_body, d.status, d.reject_reason,
    d.reviewed_at, d.created_at"""


class SenderRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    email_id: UUID
    sender: str


class DraftsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def create(self, run_id: UUID, subject: str, body: str) -> DraftRow:
        row = await self._db.fetch_one(
            DraftRow,
            """INSERT INTO drafts AS d (run_id, subject, body, original_body, status)
               VALUES (%s, %s, %s, %s, %s)
               RETURNING d.id, d.run_id, d.subject, d.body, d.original_body, d.status,
                         d.reject_reason, d.reviewed_at, d.created_at""",
            (run_id, subject, body, body, DraftStatus.PENDING),
        )
        if row is None:
            message = "Draft insert returned no row"
            raise RuntimeError(message)
        return row

    async def find_for_run(self, run_id: UUID) -> DraftRow | None:
        return await self._db.fetch_one(
            DraftRow,
            f"""SELECT {DRAFT_COLUMNS} FROM drafts d WHERE d.run_id = %s
                ORDER BY d.created_at DESC LIMIT 1""",
            (run_id,),
        )

    async def find_owned(self, draft_id: UUID, owner_id: UUID) -> DraftOwner | None:
        draft = await self._db.fetch_one(
            DraftRow,
            f"""SELECT {DRAFT_COLUMNS} FROM drafts d
                JOIN agent_runs r ON r.id = d.run_id
                JOIN emails e ON e.id = r.email_id
                WHERE d.id = %s AND e.owner_id = %s""",
            (draft_id, owner_id),
        )
        if draft is None:
            return None
        sender = await self._db.fetch_one(
            SenderRow,
            """SELECT e.id AS email_id, e.from_address AS sender FROM drafts d
               JOIN agent_runs r ON r.id = d.run_id JOIN emails e ON e.id = r.email_id
               WHERE d.id = %s""",
            (draft_id,),
        )
        if sender is None:
            return None
        return DraftOwner(draft=draft, email_id=sender.email_id, sender=sender.sender)

    async def review(
        self, draft_id: UUID, status: DraftStatus, body: str, reject_reason: str | None
    ) -> DraftRow | None:
        return await self._db.fetch_one(
            DraftRow,
            """UPDATE drafts AS d SET status = %s, body = %s, reject_reason = %s,
                                      reviewed_at = now()
               WHERE d.id = %s AND d.status = %s
               RETURNING d.id, d.run_id, d.subject, d.body, d.original_body, d.status,
                         d.reject_reason, d.reviewed_at, d.created_at""",
            (status, body, reject_reason, draft_id, DraftStatus.PENDING),
        )

    async def save_body(self, draft_id: UUID, body: str) -> DraftRow | None:
        return await self._db.fetch_one(
            DraftRow,
            """UPDATE drafts AS d SET body = %s
               WHERE d.id = %s AND d.status = %s
               RETURNING d.id, d.run_id, d.subject, d.body, d.original_body, d.status,
                         d.reject_reason, d.reviewed_at, d.created_at""",
            (body, draft_id, DraftStatus.PENDING),
        )

    async def reopen(self, draft_id: UUID) -> DraftRow | None:
        return await self._db.fetch_one(
            DraftRow,
            """UPDATE drafts AS d SET status = %s, reviewed_at = NULL
               WHERE d.id = %s AND d.status IN (%s, %s)
               RETURNING d.id, d.run_id, d.subject, d.body, d.original_body, d.status,
                         d.reject_reason, d.reviewed_at, d.created_at""",
            (DraftStatus.PENDING, draft_id, DraftStatus.APPROVED, DraftStatus.EDITED),
        )
