from uuid import UUID

from email_agent.constants.enums import SourceKind
from email_agent.database import Database
from email_agent.models.sources import SourceDetailRow, SourceHit, SourceRow
from email_agent.models.usage import TotalRow

COLUMNS = """id, name, filename, content_type, kind, size_bytes,
             length(extracted_text) AS chars, enabled, created_at"""


MIN_KEYWORD_MATCHES = 2


class SourcesRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def list_for_owner(self, owner_id: UUID) -> list[SourceRow]:
        return await self._db.fetch(
            SourceRow,
            f"SELECT {COLUMNS} FROM data_sources WHERE owner_id = %s ORDER BY created_at, id",
            (owner_id,),
        )

    async def count(self, owner_id: UUID) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM data_sources WHERE owner_id = %s",
            (owner_id,),
        )
        return int(row.total) if row else 0

    async def insert(
        self,
        owner_id: UUID,
        name: str,
        filename: str,
        content_type: str,
        kind: SourceKind,
        size_bytes: int,
        text: str,
    ) -> SourceRow:
        row = await self._db.fetch_one(
            SourceRow,
            f"""INSERT INTO data_sources
                (owner_id, name, filename, content_type, kind, size_bytes, extracted_text)
                VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING {COLUMNS}""",
            (owner_id, name, filename, content_type, kind, size_bytes, text),
        )
        if row is None:
            message = "Data source insert returned no row"
            raise RuntimeError(message)
        return row

    async def set_enabled(self, source_id: UUID, owner_id: UUID, enabled: bool) -> SourceRow | None:
        return await self._db.fetch_one(
            SourceRow,
            f"""UPDATE data_sources SET enabled = %s WHERE id = %s AND owner_id = %s
                RETURNING {COLUMNS}""",
            (enabled, source_id, owner_id),
        )

    async def get_detail(self, source_id: UUID, owner_id: UUID) -> SourceDetailRow | None:
        return await self._db.fetch_one(
            SourceDetailRow,
            f"""SELECT {COLUMNS}, extracted_text AS text FROM data_sources
                WHERE id = %s AND owner_id = %s""",
            (source_id, owner_id),
        )

    async def update(
        self, source_id: UUID, owner_id: UUID, name: str, text: str
    ) -> SourceDetailRow | None:
        return await self._db.fetch_one(
            SourceDetailRow,
            f"""UPDATE data_sources SET name = %s, extracted_text = %s
                WHERE id = %s AND owner_id = %s
                RETURNING {COLUMNS}, extracted_text AS text""",
            (name, text, source_id, owner_id),
        )

    async def delete(self, source_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM data_sources WHERE id = %s AND owner_id = %s", (source_id, owner_id)
        )
        return deleted > 0

    async def search(
        self, owner_id: UUID, keywords: list[str], limit: int, chars: int
    ) -> list[SourceHit]:
        if not keywords:
            return []
        return await self._db.fetch(
            SourceHit,
            """SELECT id, name, kind, left(extracted_text, %s) AS text
               FROM data_sources, to_tsquery('simple', %s) AS q
               WHERE owner_id = %s AND enabled AND tsv @@ q
                 AND (SELECT count(*) FROM unnest(%s::text[]) AS word
                      WHERE tsv @@ to_tsquery('simple', word)) >= %s
               ORDER BY ts_rank_cd(tsv, q) DESC, created_at
               LIMIT %s""",
            (
                chars,
                " | ".join(keywords),
                owner_id,
                keywords,
                min(len(keywords), MIN_KEYWORD_MATCHES),
                limit,
            ),
        )

    async def find_containing(self, owner_id: UUID, token: str, chars: int) -> list[SourceHit]:
        return await self._db.fetch(
            SourceHit,
            """SELECT id, name, kind, left(extracted_text, %s) AS text
               FROM data_sources
               WHERE owner_id = %s AND enabled AND strpos(lower(extracted_text), lower(%s)) > 0
               ORDER BY created_at, id""",
            (chars, owner_id, token),
        )

    async def find_by_ids(self, owner_id: UUID, ids: list[UUID], chars: int) -> list[SourceHit]:
        return await self._db.fetch(
            SourceHit,
            """SELECT id, name, kind, left(extracted_text, %s) AS text
               FROM data_sources
               WHERE owner_id = %s AND id = ANY(%s)
               ORDER BY created_at, id""",
            (chars, owner_id, ids),
        )
