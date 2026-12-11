from email_agent.constants.limits import KB_SNIPPET_CHARS
from email_agent.database import Database
from email_agent.models.domain import KbHit


class KbRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def upsert(self, slug: str, title: str, content: str) -> None:
        await self._db.execute(
            """INSERT INTO kb_articles (slug, title, content) VALUES (%s, %s, %s)
               ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content""",
            (slug, title, content),
        )

    async def search(self, query: str, limit: int) -> list[KbHit]:
        if not query:
            return []
        return await self._db.fetch(
            KbHit,
            """SELECT slug, title, left(content, %s) AS snippet
               FROM kb_articles, to_tsquery('english', %s) AS q
               WHERE tsv @@ q
               ORDER BY ts_rank_cd(tsv, q) DESC, slug
               LIMIT %s""",
            (KB_SNIPPET_CHARS, query, limit),
        )
