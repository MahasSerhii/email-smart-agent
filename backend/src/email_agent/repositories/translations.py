from uuid import UUID

from email_agent.database import Database
from email_agent.models.domain import TranslationRow


class TranslationsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def find(self, email_id: UUID, language: str) -> TranslationRow | None:
        return await self._db.fetch_one(
            TranslationRow,
            "SELECT language, subject, body FROM email_translations "
            "WHERE email_id = %s AND language = %s",
            (email_id, language),
        )

    async def save(self, email_id: UUID, translation: TranslationRow) -> None:
        await self._db.execute(
            """INSERT INTO email_translations (email_id, language, subject, body)
               VALUES (%s, %s, %s, %s)
               ON CONFLICT (email_id, language)
               DO UPDATE SET subject = EXCLUDED.subject, body = EXCLUDED.body""",
            (email_id, translation.language, translation.subject, translation.body),
        )
