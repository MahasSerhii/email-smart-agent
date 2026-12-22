from uuid import UUID

from email_agent.database import Database
from email_agent.models.domain import ParsedEmail, SentReplyRow, ThreadKeyRow
from email_agent.utils.quote_match import quotes_reply
from email_agent.utils.thread_subject import SQL_PREFIX, normalize_subject

THREAD_REPLY_CANDIDATES = 10


class ThreadKeys:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def find(self, owner_id: UUID, email: ParsedEmail) -> str | None:
        if email.references:
            row = await self._db.fetch_one(
                ThreadKeyRow,
                """SELECT thread_key FROM emails
                   WHERE owner_id = %s AND trashed_at IS NULL AND thread_key IS NOT NULL
                     AND btrim(message_id, '<> ') = ANY(%s)
                   ORDER BY received_at ASC LIMIT 1""",
                (owner_id, email.references),
            )
            if row:
                return row.thread_key
        if (
            not email.references
            and normalize_subject(email.subject) == email.subject.strip().lower()
        ):
            return None
        replies = await self._db.fetch(
            SentReplyRow,
            f"""SELECT e.thread_key, o.body
                FROM outbox o JOIN emails e ON e.id = o.email_id
                WHERE o.owner_id = %s AND o.sent_at IS NOT NULL AND e.thread_key IS NOT NULL
                  AND e.trashed_at IS NULL AND lower(e.from_address) = lower(%s)
                  AND lower(btrim(regexp_replace(e.subject, '{SQL_PREFIX}', '', 'i'))) = %s
                ORDER BY o.sent_at DESC LIMIT %s""",
            (owner_id, email.sender, normalize_subject(email.subject), THREAD_REPLY_CANDIDATES),
        )
        quoted = next(
            (item.thread_key for item in replies if quotes_reply(email.body, item.body)), None
        )
        if quoted or email.references:
            return quoted
        row = await self._db.fetch_one(
            ThreadKeyRow,
            f"""SELECT thread_key FROM emails
                WHERE owner_id = %s AND trashed_at IS NULL AND thread_key IS NOT NULL
                  AND lower(from_address) = lower(%s)
                  AND lower(btrim(regexp_replace(subject, '{SQL_PREFIX}', '', 'i'))) = %s
                ORDER BY received_at DESC LIMIT 1""",
            (owner_id, email.sender, normalize_subject(email.subject)),
        )
        return row.thread_key if row else None
