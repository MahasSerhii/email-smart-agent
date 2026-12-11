from uuid import UUID

from psycopg.types.json import Jsonb

from email_agent.constants.enums import AuditAction, AuditActor
from email_agent.database import Database
from email_agent.models.domain import AuditRow
from email_agent.models.json_types import JsonObject


class AuditRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def add(
        self, run_id: UUID | None, actor: AuditActor, action: AuditAction, payload: JsonObject
    ) -> None:
        await self._db.execute(
            "INSERT INTO audit_log (run_id, actor, action, payload) VALUES (%s, %s, %s, %s)",
            (run_id, actor, action, Jsonb(payload)),
        )

    async def list_for_run(self, run_id: UUID) -> list[AuditRow]:
        return await self._db.fetch(
            AuditRow,
            """SELECT actor, action, payload, created_at FROM audit_log
               WHERE run_id = %s ORDER BY created_at, id""",
            (run_id,),
        )
