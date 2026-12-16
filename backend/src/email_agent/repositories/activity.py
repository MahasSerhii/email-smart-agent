from uuid import UUID

from email_agent.constants.enums import AuditAction
from email_agent.database import Database
from email_agent.models.activity import ActivityRow

ACTIVITY_ACTIONS: tuple[AuditAction, ...] = (
    AuditAction.EMAIL_RECEIVED,
    AuditAction.DRAFT_CREATED,
    AuditAction.ESCALATED,
    AuditAction.EMAIL_IGNORED,
    AuditAction.INJECTION_SUSPECTED,
    AuditAction.RUN_FAILED,
    AuditAction.DRAFT_APPROVED,
    AuditAction.DRAFT_EDITED,
    AuditAction.DRAFT_REJECTED,
    AuditAction.AUTO_REPLY_QUEUED,
    AuditAction.AUTO_REPLY_SKIPPED,
    AuditAction.MAIL_SENT,
    AuditAction.MAIL_SEND_FAILED,
    AuditAction.MAIL_CANCELLED,
)

ACTIVITY_SQL = """
SELECT a.id, a.action, a.created_at, e.id AS email_id, e.subject, e.from_address,
       COUNT(*) OVER ()::int AS total
FROM audit_log a
JOIN agent_runs r ON r.id = a.run_id
JOIN emails e ON e.id = r.email_id
WHERE e.owner_id = %s
  AND a.action = ANY(%s)
  AND NOT (
    a.action IN ('draft_approved', 'draft_edited')
    AND EXISTS (
      SELECT 1 FROM audit_log auto
      WHERE auto.run_id = a.run_id AND auto.action = 'auto_reply_queued'
    )
  )
ORDER BY a.created_at DESC, a.id
LIMIT %s OFFSET %s
"""


class ActivityRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def page(self, owner_id: UUID, limit: int, offset: int) -> list[ActivityRow]:
        actions = [action.value for action in ACTIVITY_ACTIONS]
        return await self._db.fetch(ActivityRow, ACTIVITY_SQL, (owner_id, actions, limit, offset))
