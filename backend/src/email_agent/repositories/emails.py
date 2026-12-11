from uuid import UUID

from email_agent.constants.enums import EmailSort, EmailSource, EmailView, SortOrder
from email_agent.database import Database
from email_agent.models.agent import Classification
from email_agent.models.domain import EmailRow, ParsedEmail
from email_agent.models.email_query import EmailQuery
from email_agent.models.usage import TotalRow

EMAIL_COLUMNS = """e.id, e.owner_id, e.source, e.from_address AS sender, e.subject, e.body,
    e.language, e.category, e.urgency, e.injection_suspected, e.mailbox_id, e.starred, e.spam,
    e.trashed_at, e.received_at,
    ARRAY(SELECT el.label_id FROM email_labels el WHERE el.email_id = e.id) AS label_ids,
    (SELECT COUNT(*)::int FROM email_comments c WHERE c.email_id = e.id) AS comment_count,
    (SELECT COUNT(*)::int FROM attachments a WHERE a.email_id = e.id) AS attachment_count"""

SORT_SQL: dict[EmailSort, str] = {
    EmailSort.RECEIVED: "e.received_at",
    EmailSort.URGENCY: (
        "CASE e.urgency WHEN 'high' THEN 2 WHEN 'normal' THEN 1 WHEN 'low' THEN 0 ELSE -1 END"
    ),
    EmailSort.CATEGORY: "e.category",
    EmailSort.SENDER: "lower(e.from_address)",
    EmailSort.SUBJECT: "lower(e.subject)",
}
ORDER_SQL: dict[SortOrder, str] = {SortOrder.ASC: "ASC", SortOrder.DESC: "DESC"}
VIEW_SQL: dict[EmailView, str] = {
    EmailView.ALL: "e.trashed_at IS NULL",
    EmailView.INBOX: "e.trashed_at IS NULL AND NOT e.spam",
    EmailView.IMPORTANT: "e.trashed_at IS NULL AND NOT e.spam AND e.starred",
    EmailView.SPAM: "e.trashed_at IS NULL AND e.spam",
    EmailView.TRASH: "e.trashed_at IS NOT NULL",
}
LIKE_ESCAPES = str.maketrans({"\\": "\\\\", "%": "\\%", "_": "\\_"})


def like_pattern(search: str | None) -> str | None:
    text = (search or "").strip()
    return f"%{text.translate(LIKE_ESCAPES)}%" if text else None


class EmailsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def insert(
        self, owner_id: UUID, source: EmailSource, email: ParsedEmail, mailbox_id: UUID | None
    ) -> EmailRow:
        row = await self._db.fetch_one(
            EmailRow,
            f"""INSERT INTO emails AS e (owner_id, source, from_address, subject, body, message_id,
                                         mailbox_id, received_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, COALESCE(%s, now()))
                RETURNING {EMAIL_COLUMNS}""",
            (
                owner_id,
                source,
                email.sender,
                email.subject,
                email.body,
                email.message_id,
                mailbox_id,
                email.sent_at,
            ),
        )
        if row is None:
            message = "Email insert returned no row"
            raise RuntimeError(message)
        return row

    async def find_owned(self, email_id: UUID, owner_id: UUID) -> EmailRow | None:
        return await self._db.fetch_one(
            EmailRow,
            f"SELECT {EMAIL_COLUMNS} FROM emails e WHERE e.id = %s AND e.owner_id = %s",
            (email_id, owner_id),
        )

    async def find_by_id(self, email_id: UUID) -> EmailRow | None:
        return await self._db.fetch_one(
            EmailRow, f"SELECT {EMAIL_COLUMNS} FROM emails e WHERE e.id = %s", (email_id,)
        )

    async def list_for_owner(self, owner_id: UUID, query: EmailQuery, limit: int) -> list[EmailRow]:
        pattern = like_pattern(query.search)
        order = f"{SORT_SQL[query.sort]} {ORDER_SQL[query.order]} NULLS LAST"
        return await self._db.fetch(
            EmailRow,
            f"""SELECT {EMAIL_COLUMNS}, r.id AS run_id, r.status AS run_status,
                       d.status AS draft_status
                FROM emails e
                LEFT JOIN LATERAL (
                  SELECT id, status FROM agent_runs WHERE email_id = e.id
                  ORDER BY created_at DESC LIMIT 1
                ) r ON true
                LEFT JOIN LATERAL (
                  SELECT status FROM drafts WHERE run_id = r.id ORDER BY created_at DESC LIMIT 1
                ) d ON true
                WHERE e.owner_id = %s AND {VIEW_SQL[query.view]}
                  AND (%s::uuid IS NULL OR e.mailbox_id = %s::uuid)
                  AND (%s::uuid IS NULL OR EXISTS (
                    SELECT 1 FROM email_labels x WHERE x.email_id = e.id AND x.label_id = %s::uuid))
                  AND (%s::text IS NULL OR e.subject ILIKE %s::text OR e.from_address ILIKE %s::text
                       OR e.body ILIKE %s::text)
                ORDER BY {order}, e.received_at DESC, e.id
                LIMIT %s""",
            (
                owner_id,
                query.mailbox_id,
                query.mailbox_id,
                query.label_id,
                query.label_id,
                pattern,
                pattern,
                pattern,
                pattern,
                limit,
            ),
        )

    async def has_message(self, owner_id: UUID, message_id: str) -> bool:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM emails WHERE owner_id = %s AND message_id = %s",
            (owner_id, message_id),
        )
        return row is not None and row.total > 0

    async def count_for_owner(self, owner_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow, "SELECT COUNT(*)::float AS total FROM emails WHERE owner_id = %s", (owner_id,)
        )
        return int(row.total) if row else 0

    async def save_classification(
        self, email_id: UUID, classification: Classification, injection_suspected: bool
    ) -> None:
        await self._db.execute(
            """UPDATE emails SET category = %s, urgency = %s, language = %s,
                                 injection_suspected = %s WHERE id = %s""",
            (
                classification.category,
                classification.urgency,
                classification.language,
                injection_suspected,
                email_id,
            ),
        )

    async def delete_owned(self, email_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM emails WHERE id = %s AND owner_id = %s", (email_id, owner_id)
        )
        return deleted > 0

    async def delete_older_than_days(self, days: float) -> int:
        return await self._db.execute(
            "DELETE FROM emails WHERE received_at < now() - (%s * interval '1 day')", (days,)
        )

    async def set_trashed(self, email_id: UUID, owner_id: UUID, trashed: bool) -> bool:
        changed = await self._db.execute(
            """UPDATE emails SET trashed_at = CASE WHEN %s THEN now() ELSE NULL END
               WHERE id = %s AND owner_id = %s""",
            (trashed, email_id, owner_id),
        )
        return changed > 0

    async def set_starred(self, email_id: UUID, owner_id: UUID, starred: bool) -> bool:
        changed = await self._db.execute(
            "UPDATE emails SET starred = %s WHERE id = %s AND owner_id = %s",
            (starred, email_id, owner_id),
        )
        return changed > 0

    async def set_spam(self, email_id: UUID, owner_id: UUID, spam: bool) -> bool:
        changed = await self._db.execute(
            "UPDATE emails SET spam = %s WHERE id = %s AND owner_id = %s",
            (spam, email_id, owner_id),
        )
        return changed > 0

    async def delete_trashed(self, owner_id: UUID) -> int:
        return await self._db.execute(
            "DELETE FROM emails WHERE owner_id = %s AND trashed_at IS NOT NULL", (owner_id,)
        )

    async def replace_labels(self, email_id: UUID, label_ids: list[UUID]) -> None:
        await self._db.execute("DELETE FROM email_labels WHERE email_id = %s", (email_id,))
        for label_id in label_ids:
            await self._db.execute(
                "INSERT INTO email_labels (email_id, label_id) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                (email_id, label_id),
            )
