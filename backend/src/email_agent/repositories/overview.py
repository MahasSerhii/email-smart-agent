from uuid import UUID

from email_agent.database import Database
from email_agent.models.domain import OverviewRow


class OverviewRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def groups(self, owner_id: UUID) -> list[OverviewRow]:
        return await self._db.fetch(
            OverviewRow,
            """SELECT e.mailbox_id, e.category, e.urgency, r.status AS run_status,
                      d.status AS draft_status, (e.trashed_at IS NOT NULL) AS trashed, e.starred, e.spam,
                      COUNT(*)::int AS total
               FROM emails e
               LEFT JOIN LATERAL (
                 SELECT id, status FROM agent_runs WHERE email_id = e.id
                 ORDER BY created_at DESC LIMIT 1
               ) r ON true
               LEFT JOIN LATERAL (
                 SELECT status FROM drafts WHERE run_id = r.id ORDER BY created_at DESC LIMIT 1
               ) d ON true
               WHERE e.owner_id = %s
               GROUP BY e.mailbox_id, e.category, e.urgency, r.status, d.status,
                        (e.trashed_at IS NOT NULL), e.starred, e.spam""",
            (owner_id,),
        )
