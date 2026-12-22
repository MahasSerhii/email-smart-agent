from uuid import UUID

from email_agent.constants.thread import THREAD_CONTEXT_LIMIT
from email_agent.database import Database
from email_agent.models.thread import ThreadMessage

THREAD_SQL = """
WITH me AS (
  SELECT thread_key, from_address, received_at
  FROM emails WHERE id = %s AND owner_id = %s
),
prior AS (
  SELECT e.id, e.subject, e.body, e.received_at
  FROM emails e, me
  WHERE e.owner_id = %s AND e.id <> %s AND e.trashed_at IS NULL
    AND e.received_at < me.received_at
    AND e.thread_key = me.thread_key
  ORDER BY e.received_at DESC
  LIMIT %s
)
SELECT 'customer' AS role, p.subject, p.body, p.received_at AS at FROM prior p
UNION ALL
SELECT 'agent', o.subject, o.body, COALESCE(o.sent_at, o.created_at)
FROM outbox o
WHERE o.email_id IN (SELECT id FROM prior) AND o.cancelled_at IS NULL AND o.failed_at IS NULL
ORDER BY at
"""


class ThreadRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def history(self, owner_id: UUID, email_id: UUID) -> list[ThreadMessage]:
        return await self._db.fetch(
            ThreadMessage,
            THREAD_SQL,
            (email_id, owner_id, owner_id, email_id, THREAD_CONTEXT_LIMIT),
        )
