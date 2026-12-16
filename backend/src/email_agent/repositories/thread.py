from datetime import datetime
from uuid import UUID

from email_agent.constants.thread import THREAD_CONTEXT_LIMIT
from email_agent.database import Database
from email_agent.models.thread import ThreadMessage
from email_agent.utils.thread_subject import SQL_PREFIX

THREAD_SQL = f"""
WITH prior AS (
  SELECT e.id, e.subject, e.body, e.received_at
  FROM emails e
  WHERE e.owner_id = %s AND e.id <> %s AND e.trashed_at IS NULL
    AND lower(e.from_address) = lower(%s)
    AND lower(btrim(regexp_replace(e.subject, '{SQL_PREFIX}', '', 'i'))) = %s
    AND e.received_at < %s
  ORDER BY e.received_at DESC
  LIMIT {THREAD_CONTEXT_LIMIT}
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

    async def history(
        self, owner_id: UUID, email_id: UUID, sender: str, subject_key: str, before: datetime
    ) -> list[ThreadMessage]:
        return await self._db.fetch(
            ThreadMessage, THREAD_SQL, (owner_id, email_id, sender, subject_key, before)
        )
